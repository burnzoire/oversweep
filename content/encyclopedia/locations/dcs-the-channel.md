---
kind: map
interactiveMap: true
sim: dcs
short: The Channel
name: "DCS: The Channel"
publisher: "Eagle Dynamics"
setting: { era: wwii, from: "1940", to: "1945", text: "The Second World War in Europe between 1940 and 1945 [1]" }
area: "About 40,000 km² of south-eastern England and north-eastern France around the English Channel [1]"
theatres: [europe]
purchase:
  - sim: dcs
    product: "DCS: The Channel Map"
    by: "Eagle Dynamics"
    links:
      - { store: "DCS Store", url: "https://www.digitalcombatsimulator.com/en/shop/terrains/the_channel_terrain/" }
sources:
  - n: 1
    title: "DCS: The Channel Map"
    publisher: "Eagle Dynamics (product page)"
    url: "https://www.digitalcombatsimulator.com/en/shop/terrains/the_channel_terrain/"
    accessed: "2026-10-28"
  - n: 2
    title: "pydcs terrain data: The Channel airports (airports.py)"
    publisher: "pydcs, an open-source Python library for building DCS World missions, whose terrain data mirrors the game's"
    url: "https://github.com/pydcs/dcs/blob/5ddcc63a2dcd661e16b14f7aa43219b93044855d/dcs/terrain/thechannel/airports.py"
    accessed: "2026-10-27"
    note: "12 airfields: Abbeville Drucat, Merville Calonne, Saint Omer Longuenesse, Dunkirk Mardyck, Manston, Hawkinge, Lympne, Detling, Eastchurch, High Halden, Headcorn and Biggin Hill."
  - n: 3
    title: "pydcs terrain data: The Channel exported projection"
    publisher: "pydcs"
    url: "https://github.com/pydcs/dcs/blob/5ddcc63a2dcd661e16b14f7aa43219b93044855d/dcs/terrain/thechannel/projection.py"
    accessed: "2026-12-06"
    note: "Transverse Mercator parameters used with the airport reference points at the same commit; DCS x is northing and y is easting."
  - n: 4
    title: "pydcs licence (LGPL-3.0)"
    publisher: "pydcs"
    url: "https://github.com/pydcs/dcs/blob/5ddcc63a2dcd661e16b14f7aa43219b93044855d/LICENSE.txt"
    accessed: "2026-12-06"
---

## Coverage

Roughly the size of Switzerland, the map covers south-eastern England and north-eastern France, with historical airfields, towns, roads, railways and ports, Chain Home radar stations and V-1 launch sites in occupied France, as a setting for the war in Europe between 1940 and 1945. [[1]](#source-1) Its airfield list has 12 fields, eight in south-east England, among them Manston and Biggin Hill, and four in France. [[2]](#source-2)

The interactive overlay converts the airport reference points from the pinned pydcs snapshot to WGS84 using its exported terrain projection. [[2]](#source-2) [[3]](#source-3) The exact DCS release represented by this pydcs snapshot is not established. Runway and tower data are from the same snapshot; navaid data are not provided by this import. pydcs is distributed under the LGPL-3.0. [[4]](#source-4)
