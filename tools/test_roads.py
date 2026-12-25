"""Road import and section continuity. Optionally compare to the source XML."""
import argparse
import json
import math
from pathlib import Path
from xml.etree import ElementTree

from road_widths import metres, road_profile, split_roads

def check_xml(path, roads):
    tags = {int(way.get('id')): {e.get('k'): e.get('v') for e in way.findall('tag')}
            for way in ElementTree.parse(path).findall('way')}
    for way_id, _, _, width, _, _, _, info in roads:
        source = tags[way_id]
        if 'width' in source:
            assert math.isclose(float(source['width']), info['width']) and width == info['width']
        if 'lanes' in source:
            assert info.get('lanes') == int(source['lanes'])
        assert source.get('lane_markings') == info.get('lane_markings')


def check():
    assert metres('3.5 m') == 3.5
    assert metres('2.5') == 2.5
    assert metres('2,5 metres') == 2.5
    assert metres('2-4') is None
    assert metres('-3') is None
    assert metres('narrow') is None
    tags = {'highway': 'secondary', 'lanes': '2', 'lane_markings': 'no'}
    inferred, meta = road_profile(1, [], tags)
    assert math.isclose(inferred, 6.4) and meta == {'lanes': 2, 'lane_markings': 'no'}
    assert road_profile(1, [], dict(tags, width='5.7'))[0] == 5.7
    assert road_profile(161835508, [], {'width': '4.0'})[0] == 4
    path = Path(__file__).resolve().parents[1] / 'data' / 'osm.json'
    roads = json.loads(path.read_text())['roads']
    for road in roads:
        sections = list(split_roads([road]))
        stitched = [sections[0][1][0]]
        for _, points, _, width, *_ in sections:
            assert points[0] == stitched[-1] and width > 0
            stitched.extend(points[1:])
        assert stitched == road[1], f'changed centerline of {road[0]}'
    parser = argparse.ArgumentParser()
    parser.add_argument('source', nargs='?', type=Path)
    source = parser.parse_args().source
    if source:
        check_xml(source, roads)
    print('OSM ways', len(roads), 'sections', len(list(split_roads(roads))))
    for key in ['width', 'lanes', 'lane_markings']:
        print(key, sum(key in road[7] for road in roads))
    print('fractional widths', sum('width' in road[7] and road[3] % 1 != 0 for road in roads))


if __name__ == '__main__':
    check()
