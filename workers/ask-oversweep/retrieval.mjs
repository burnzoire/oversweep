// Browser Pagefind IDs are hints. Only server-owned text reaches the model.
const stop = new Set('a an and are as at be can could do does for from has have how i in is it its me of on or please tell that the them there these they this those to was what when where which who why will with would you available listed about one many affect again'.split(' '));
const titleNoise = new Set(['airport', 'international', 'airbase', 'air', 'base']);
export function terms(text = '') {
  return (text.toLowerCase().replace(/([a-z])[–—-](?=[a-z])/g, '$1 ').replace(/\b([a-z]{1,4})[-–]?(\d{1,4})[a-z]?\b/g, '$1-$2')
    .match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu) ?? [])
    .filter(t => !stop.has(t)).map(t => t.length > 3 && t.endsWith('s') ? t.slice(0, -1) : t);
}
const glossary = id => id.startsWith('/encyclopedia/terminology/#');
const entity = id => /\/encyclopedia\/(aircraft|locations|ordnance|radar-sensors)\//.test(id);
const root = id => id.split('#')[0];
const thisSite = '(?:oversweep|(?:this|the) site)';
// Anchored to the whole message: "manual" is also a cockpit switch position.
const catalogueQuestion = new RegExp(String.raw`^\W*(?:(?:and|so|hi|hello)[, ]+)?(?:` + [
  String.raw`(?:what|which|how many)(?: [\w-]+){0,2} manuals (?:do you (?:have|offer)|have you got|are (?:there|available|here)|does ${thisSite} (?:have|offer))`,
  String.raw`(?:list|show)(?: me)?(?: [\w-]+){0,3} manuals`,
  String.raw`(?:do you (?:have|offer)|have you got)(?! to\b)(?: [\w/-]+){0,3}(?<! (?:in|on|to)) manuals?(?: for [^?.!]+)?`,
  String.raw`(?:is|are) there(?: any| an?)?(?: other)?(?: aircraft)? manuals?(?: for (?:the |an? )?(?:[\w/-]*\d[\w/-]*|hornet|tomcat|viper|warthog|eagle|apache|harrier|other aircraft))?`,
  String.raw`(?:what|which) aircraft (?:have manuals|do you have manuals for)`,
  String.raw`(?:what|which) (?:aircraft|planes|jets|airframes) (?:are covered|can i learn|(?:do you|does ${thisSite}) (?:cover|have|support))`,
].join('|') + String.raw`)(?: yet| so far| here)?[\s?.!]*$`, 'i');
const pageQuestion = /\b(?:this|current) (?:page|article|module|guide|lesson|section)\b|\bsummari[sz]e the (?:page|article)\b|\b(?:summari[sz]e|explain) this[?.!\s]*$/i;
const aircraftRecord = /^\/encyclopedia\/aircraft\/[^/#]+\/$/;
const thisAircraft = /\bthis (?:aircraft|airplane|jet|plane|fighter|helicopter)\b/i;
const recordNouns = [
  [aircraftRecord, thisAircraft],
  [/^\/encyclopedia\/locations\/[^/#]+\/$/, /\bthis (?:airfield|airport|map)\b/i],
  [/^\/encyclopedia\/ordnance\/[^/#]+\/$/, /\bthis (?:weapon|missile|bomb)\b/i],
  [/^\/encyclopedia\/radar-sensors\/[^/#]+\/$/, /\bthis (?:radar|sensor)\b/i],
  [/^\/encyclopedia\/pop-culture\/[^/#]+\/$/, /\bthis (?:film|movie)\b/i],
];
const namesPage = (question, id) => recordNouns.some(([page, noun]) => page.test(id) && noun.test(question));
const isRecord = row => /#af-/.test(row.id) || recordNouns.some(([page]) => page.test(row.id));
const pageWords = new Set(['page', 'current', 'article', 'module', 'guide', 'lesson', 'section', 'summarise', 'summarize', 'summary', 'here']);
const leaf = id => glossary(id) || /#af-/.test(id);
function intent(question) {
  const query = [...new Set(terms(question))];
  const referential = /\b(it|its|they|their|them|that|those|this|same|which one)\b/i.test(question);
  const definition = /^(?:what(?:’s|'s| is| are) (?!the |its |their |that |this )|define |explain |tell me about )/i.test(question);
  const independent = !referential && (definition || /^how (?:do|does)\b/i.test(question));
  const followUp = !independent && (referential || /^(?:and|what about|how about|also)\b/i.test(question) || query.length <= 2 && !/\b(?:for|at|in)\s+\S/i.test(question));
  return {query, referential, definition, independent, followUp};
}

export function prepareCorpus(corpus) {
  const rows = Object.entries(corpus).map(([id, value]) => {
    const tokens = terms(value.title + ' ' + value.text);
    const counts = new Map();
    for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
    const labels = value.name ? [value.name] : [value.title];
    if (id.startsWith('/encyclopedia/aircraft/')) labels.push(value.title.replace(/\b[A-Z]{1,4}[-–]?\d+[A-Z0-9/-]*\b/g, '').trim());
    const lead = value.text.split(/[.!?]/)[0];
    if (glossary(id) && terms(lead).length <= 6) labels.push(lead);
    return { id, ...value, counts, length: tokens.length, titleWords: new Set(terms(value.title)), mapName: /\/locations\/(?:dcs-|bms-|falcon4-)/.test(id) && !id.includes("#") ? value.title.replace(/^(?:DCS|Falcon BMS|Falcon 4\.0):?\s*/i, "").toLowerCase() : undefined, labels: labels.map(label => [...new Set(terms(label))].filter(t => /#af-/.test(id) || !titleNoise.has(t))) };
  });
  const averageLength = rows.reduce((sum, row) => sum + row.length, 0) / (rows.length || 1);
  const frequency = new Map();
  for (const row of rows) for (const word of row.counts.keys()) frequency.set(word, (frequency.get(word) ?? 0) + 1);
  return {
    averageLength,
    weights: [...frequency].map(([t, count]) => [t, Math.log(1 + rows.length / (1 + count))]),
    rows: rows.map(({ id, counts, length, titleWords, mapName, labels }) => ({ id, counts: [...counts], length, titleWords: [...titleWords], mapName, labels })),
  };
}

// Production receives build-prepared metadata. Tests can prepare tiny fixtures.
export function createRetriever(corpus, prepared = prepareCorpus(corpus)) {
  const rows = prepared.rows.map(row => ({ ...row, ...corpus[row.id], counts: new Map(row.counts), titleWords: new Set(row.titleWords) }));
  const byId = new Map(rows.map(row => [row.id, row]));
  const catalogue = rows.find(row => row.catalogueAnswer);
  const procedures = rows.filter(row => row.procedure && byId.get(root(row.id))?.text)
    .map(row => ({ row, match: new RegExp(row.procedure.match, 'i'), exclude: new RegExp(row.procedure.exclude, 'i') }));
  const excludedProcedureRoots = question => new Set(procedures
    .filter(({ exclude }) => exclude.test(question)).map(({ row }) => root(row.id)));
  const averageLength = prepared.averageLength;
  const weights = new Map(prepared.weights);
  const weight = t => weights.get(t) ?? Math.log(1 + rows.length);
  const roots = rows.filter(row => !row.id.includes('#') || leaf(row.id));
  const candidates = rows.filter(row => !/#(?:sources(?:-title)?|terms-title|contents-title|[^#]*fig-title)$/.test(row.id));
  const acronymTerms = new Set(roots.filter(row => glossary(row.id) && row.title === row.title.toUpperCase()).flatMap(row => [...row.titleWords]));
  function named(question) {
    const excluded = excludedProcedureRoots(question);
    const query = new Set(terms(question));
    const phrase = [...query].join(' ');
    const scopes = new Set(roots.filter(row => row.mapName && question.toLowerCase().includes(row.mapName)).map(row => row.id));
    let matches = roots.filter(row => (!excluded.size || !excluded.has(root(row.id))) &&
      (!/#af-/.test(row.id) || !scopes.size || scopes.has(root(row.id)))).map(row => {
      let evidence = '';
      const score = Math.max(0, ...row.labels.filter(title => title.length).map(title => {
        const matched = title.filter(t => query.has(t));
        const coverage = matched.length / title.length;
        const strong = /#af-/.test(row.id) ? coverage === 1 && phrase.includes(title.join(" ")) : row.mapName ? question.toLowerCase().includes(row.mapName) : entity(row.id)
          ? coverage >= .6 || matched.some(t => /\d/.test(t)) || (row.id.includes('/locations/') && matched.some(t => weight(t) > 3))
          : coverage === 1 && query.size === title.length && phrase.includes(title.join(' '));
        if (strong) evidence = matched.join(' ');
        return strong ? matched.reduce((n, t) => n + weight(t), 0) * coverage * (entity(row.id) ? 2 : 1) : 0;
      }));
      return { row, score, evidence };
    }).filter(x => x.score > 0).sort((a, b) => b.score - a.score || Number(leaf(a.row.id)) - Number(leaf(b.row.id)) || a.row.id.localeCompare(b.row.id));
    const scopedNames = new Set(matches.filter(item => /#af-/.test(item.row.id) && scopes.has(root(item.row.id))).map(item => item.evidence));
    if (scopedNames.size) matches = matches.filter(item => !scopes.has(item.row.id) && (!scopedNames.has(item.evidence) || /#af-/.test(item.row.id)));
    if (!matches.length) return [];
    const first = matches[0];
    const seen = new Map();
    return matches.filter(item => {
      if (item !== first && (!entity(first.row.id) || !entity(item.row.id))) return false;
      const previous = seen.get(item.evidence);
      if (previous && !(/#af-/.test(previous.id) && /#af-/.test(item.row.id) && root(previous.id) !== root(item.row.id))) return false;
      seen.set(item.evidence, item.row); return true;
    }).slice(0, 3).map(item => item.row);
  }
  return function retrieve(question, { history = [], previous = '', ids = [], topic, page } = {}) {
    if (catalogue && catalogueQuestion.test(question)) {
      const { id, title, text, catalogueAnswer } = catalogue;
      return { subject: title, topic: topic ?? [], catalogueAnswer, passages: [{ id, title, text, kind: 'article' }] };
    }
    const viewing = byId.get(page);
    const airframes = catalogue?.airframes ?? [];
    const pageAirframe = airframes.find(airframe => page?.startsWith(airframe.manual));
    const pageAircraft = byId.get(pageAirframe?.record) ?? (viewing && aircraftRecord.test(viewing.id) ? viewing : undefined);
    const aboutPage = Boolean(viewing) && pageQuestion.test(question);
    const { query: asked, referential, definition, independent, followUp } = intent(question);
    const query = aboutPage ? asked.filter(t => !pageWords.has(t)) : asked;
    const priorQuestions = history.filter(turn => turn.role === 'user').map(turn => turn.content);
    let prior = topic === undefined
      ? [...(previous ? [previous] : []), ...priorQuestions].reverse().map(named).find(matches => matches.some(row => entity(row.id))) ?? []
      : topic.map(id => byId.get(id)).filter(Boolean);
    // Replay every unanswered turn since the last assistant reply. A dependent
    // failed follow-up must not undo an earlier explicit subject switch.
    const lastAssistant = history.findLastIndex(turn => turn.role === 'assistant');
    for (const unanswered of history.slice(lastAssistant + 1)) {
      const earlierIntent = intent(unanswered.content);
      let newer = named(unanswered.content);
      if (prior.length && !earlierIntent.independent && newer.every(row => glossary(row.id))) newer = [];
      if (newer.length) prior = newer;
      else if (!earlierIntent.followUp) prior = [];
    }
    let subjects = named(question);
    if (prior.length && !independent && subjects.every(row => glossary(row.id))) subjects = [];
    if (!subjects.length && followUp) subjects = prior;
    if (referential && /\b(differ|different|compare|than|versus|vs|same)\b/i.test(question) && subjects.length && prior.length) {
      subjects = [...new Map([...prior, ...subjects].map(row => [row.id, row])).values()].slice(0, 3);
    }
    if (aboutPage) subjects = [viewing, ...subjects.filter(row => row !== viewing && !glossary(row.id))].slice(0, 3);
    else if ((pageAircraft && thisAircraft.test(question)) || (viewing && namesPage(question, viewing.id))) {
      const here = (thisAircraft.test(question) && pageAircraft) || viewing;
      const others = [...named(question), ...(/\b(?:it|them)\b/i.test(question) ? prior : [])].filter(row => row !== here && isRecord(row));
      subjects = [...new Set([here, ...others])].slice(0, 3);
    } else if (viewing && !history.length && !subjects.length && query.length <= 2 && /\b(?:it|its)\b/i.test(question)) subjects = [viewing];
    const excluded = excludedProcedureRoots(question);
    const searchable = excluded.size ? candidates.filter(row => !excluded.has(root(row.id))) : candidates;
    if (excluded.size) subjects = subjects.filter(row => !excluded.has(root(row.id)));
    const subjectRoots = new Set(subjects.filter(row => !leaf(row.id)).map(row => root(row.id)));
    const subjectIds = new Set(subjects.map(row => row.id));
    // The aircraft a question is about when it names none.
    const isAircraft = row => aircraftRecord.test(row.id);
    const assumed = aboutPage || subjects.some(isAircraft) ? undefined
      : prior.find(isAircraft) ?? [...priorQuestions].reverse().flatMap(named).find(isAircraft) ?? pageAircraft;
    const aircraft = assumed ?? (thisAircraft.test(question) ? pageAircraft : undefined);
    const airframe = airframes.find(candidate => candidate.record === aircraft?.id);
    // Only a question that ends at the task: "take off from a carrier" is about something else.
    const bareTask = /\btake[\s–—-]*off(?: (?:checklist|procedure|walkthrough))?[\s?.!]*$/i.test(question);
    const procedure = (subjects.length === 1 || (!subjects.length && bareTask)) && procedures.find(({ row, match }) =>
      !excluded.has(root(row.id)) && (subjectIds.has(root(row.id)) ||
        ((subjectIds.has(row.procedure.aircraft) || (!subjects.length && assumed?.id === row.procedure.aircraft)) && match.test(question))))?.row;
    if (procedure) {
      const record = byId.get(procedure.procedure.aircraft) ?? subjects[0];
      return {
        subject: record.title,
        aircraft: airframes.find(candidate => candidate.record === record.id)?.title ?? record.title,
        topic: [record.id],
        guide: root(procedure.id),
        passages: [procedure, byId.get(root(procedure.id))].map(({ id, title, text }) => ({
          id, title, text: text.slice(0, 3500), kind: 'simulator_record', scope: procedure.procedure.scope,
        })),
      };
    }
    const previousTerms = referential ? terms(priorQuestions.at(-1) ?? previous) : followUp && !subjects.length ? terms(priorQuestions.slice(-3).join(' ') || previous) : [];
    const queryTerms = [...new Set([...query, ...previousTerms])];
    const scores = new Map();
    const score = row => {
      if (!scores.has(row.id)) scores.set(row.id, queryTerms.reduce((n, t) => {
        const tf = Math.min(3, row.counts.get(t) ?? 0);
        return n + weight(t) * (query.includes(t) ? 1 : .3) * (tf * 2.2 / (tf + 1.2 * (.25 + .75 * Math.min(row.length, 250) / averageLength)) + (row.titleWords.has(t) ? 1 : 0));
      }, 2 * [...new Set([...query, ...previousTerms.filter(t => weight(t) > 3)])].filter(t => row.counts.has(t)).length ** 2));
      return scores.get(row.id);
    };
    const onSubject = row => subjectIds.has(row.id) || subjectRoots.has(root(row.id));
    const ranked = searchable.filter(row => !subjects.length || onSubject(row))
      .map(row => ({ row, score: score(row) + (!subjects.length && definition && (row.id.startsWith('/manual/') || glossary(row.id)) ? 3 : 0) + (subjects.length && row.id.endsWith('#sims-title') ? 3 : 0) + (subjectIds.has(row.id) ? 1 : 0) + (!subjects.length && ids.includes(row.id) ? 1 : 0) }))
      .filter(x => subjects.length || x.score > 0).sort((a, b) => b.score - a.score || a.row.id.localeCompare(b.row.id));
    // Reserve a relevant section for EACH explicitly named record in a comparison.
    const selected = [];
    for (const subject of subjects) {
      const best = ranked.find(x => x.row.id === subject.id || (!leaf(subject.id) && root(x.row.id) === root(subject.id)))?.row;
      for (const row of [subject, best]) if (row && !selected.includes(row)) selected.push(row);
    }
    // Table links are the authoritative article-to-row join, including fields
    // omitted by the shorter narrative record (for example measured headings).
    const linked = searchable.filter(row => row.record && subjectIds.has(row.record))
      .sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id));
    for (const row of linked) if (selected.length < 6 && !selected.includes(row)) selected.push(row);
    for (const { row } of ranked) if (selected.length < (subjects.length ? 4 : 6) && !selected.includes(row)) selected.push(row);
    if (subjects.length && query.length && !subjects.every(row => /#af-/.test(row.id))) {
      const subjectTerms = new Set(subjects.flatMap(row => [...row.titleWords]));
      const concepts = queryTerms.filter(t => !subjectTerms.has(t) && weight(t) > 1);
      const needsExplanation = concepts.some(t => !selected.some(row => row.counts.has(t)));
      const acronyms = new Set(terms(selected.map(row => row.text).join(' ').match(/\b[A-Z][A-Z0-9]{1,7}\b/g)?.join(' ') ?? ''));
      const acronymQuestion = query.some(t => acronymTerms.has(t));
      const helperScore = row => score(row) + (acronymQuestion ? [...acronyms].reduce((n, t) => n + (row.counts.has(t) ? weight(t) : 0), 0) : 0);
      const related = searchable.filter(row => (row.id.startsWith('/manual/') && row.id.includes('#') || glossary(row.id)) && !onSubject(row) && concepts.some(t => row.counts.has(t)))
        .map(row => ({ row, score: helperScore(row) })).sort((a, b) => b.score - a.score || a.row.text.length - b.row.text.length);
      const definition = subjects.every(row => glossary(row.id)) ? undefined : related.find(x => glossary(x.row.id) && [...x.row.titleWords].every(t => concepts.includes(t)))?.row;
      const explanation = related.find(x => x.row.id.startsWith('/manual/') && x.row.text.length > 300)?.row;
      const headingTerms = previousTerms.length ? previousTerms.filter(t => !subjectTerms.has(t)) : concepts;
      const headingScore = row => {
        const heading = [...new Set(terms(row.title.split('·').at(-1)))];
        return heading.filter(t => headingTerms.includes(t)).length / (heading.length || 1);
      };
      const headingExplanation = related.filter(x => x.row.id.startsWith('/manual/') && x.row !== explanation && headingScore(x.row) > 0)
        .sort((a, b) => headingScore(b.row) - headingScore(a.row) || b.score - a.score)[0]?.row;
      if (needsExplanation) for (const row of [definition, explanation, headingExplanation]) if (row && selected.length < 6) selected.push(row);
    }
    if (aircraft) {
      const theirs = row => root(row.id) === aircraft.id || (airframe && row.id.startsWith(airframe.manual));
      const own = searchable.filter(row => theirs(row) && !selected.includes(row) && query.some(t => row.titleWords.has(t)))
        .sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id)).slice(0, 2);
      selected.splice(6 - own.length, own.length, ...own);
    }
    let remaining = 14000;
    return { subject: subjects.map(row => row.title).join(' and ') || undefined, aircraft: airframe?.title ?? aircraft?.title, topic: subjects.map(row => row.id), passages: selected.map((row, index) => {
      const limit = Math.min(3500, Math.floor(remaining / (selected.length - index)));
      const anchor = query.filter(t => row.counts.has(t)).sort((a, b) => weight(b) - weight(a))[0];
      const escaped = anchor?.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const found = escaped ? row.text.toLowerCase().search(new RegExp(escaped)) : 0;
      const start = row.text.length > limit ? Math.max(0, found - Math.floor(limit / 3)) : 0;
      const text = start > 0
        ? row.text.slice(0, 250) + " … " + row.text.slice(start, start + Math.max(0, limit - 253))
        : row.text.slice(0, limit);
      remaining -= text.length;
      if (row.procedure) return { id: row.id, title: row.title, text, kind: 'simulator_record', scope: row.procedure.scope };
      return { id: row.id, title: row.title, text, kind: /#af-/.test(row.id) ? "simulator_record" : row.id.startsWith("/manual/") ? "explanation" : "article", ...(/#af-/.test(row.id) ? { scope: row.title.split(" · ").slice(1).join(" · ") } : {}) };
    }).filter(row => row.text) };
  };
}
