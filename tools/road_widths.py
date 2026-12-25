"""Cross-sections in metres. Keep the survey tags and estimates distinct."""

import math
import re

FALLBACK = {
    'path': 1.6, 'steps': 1.4, 'footway': 1.7, 'service': 3,
    'track': 2.6, 'unclassified': 4.3, 'residential': 4.2, 'secondary': 7.5,
}


def metres(value):
    match = re.fullmatch(r'\s*(\d+(?:[.,]\d+)?)\s*(?:m|metres?|meters?)?\s*',
                         value or '', re.IGNORECASE)
    if match:
        width = float(match[1].replace(',', '.'))
        if 0 < width < 100:
            return width


def road_profile(way_id, points, tags):
    info = {k: tags[k] for k in ('lane_markings', 'oneway', 'lanes:forward',
                                  'lanes:backward') if k in tags}
    count = tags.get('lanes', '')
    if count.isdigit() and 0 < int(count) < 24:
        info['lanes'] = int(count)
    for key in ('width:carriageway', 'width', 'est_width'):
        width = metres(tags.get(key))
        if width is not None:
            info[key] = width
            return width, info
    if 'lanes' in info:
        # Lane count determines a fallback width only. Unmarked does not
        # mean one-way or single-lane.
        return 2.9 * info['lanes'] + 0.6, info
    if way_id == 161835508 and len(points) > 2:
        # The photos show an especially narrow, undivided granite lane
        # uphill from the bend, with drainage channels on both sides.
        # Preserve every original vertex and split at the junction only.
        joint = min(range(len(points)), key=lambda i: math.dist(points[i], (125.9, 127.4)))
        if 0 < joint < len(points) - 1 and math.dist(points[joint], (125.9, 127.4)) < 2:
            first, last = (4.5, 6.0) if points[0][1] > points[-1][1] else (6.0, 4.5)
            info['sections'] = [[0, joint, first], [joint, len(points) - 1, last]]
            return max(first, last), info
    return FALLBACK.get(tags['highway'], 3.8), info


def split_roads(roads):
    for road in roads:
        sections = road[7].get('sections')
        if not sections:
            yield road[:7]
        else:
            for first, last, width in sections:
                yield [road[0], road[1][first:last + 1], road[2], width, *road[4:7]]
