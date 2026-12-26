"""The Pacific's clouds of 1 November 2020, 18:14 UTC, measured from the photographs the space station's crew took of them: pacific_clouds.jpg
and pacific_heights.jpg, the maps a film's globe wears (`clouds`' `src` and `heights`, in the form earth_pieces.py names).

  node scripts/pod.mjs run --pod <pod> --back films/pictures -- python3 films/pictures/pacific_clouds.py [<first step> [<last step>]]

It wants a card of 24 GB and goes from the first step to the last in about a quarter of an hour; what a step leaves lies in /tmp/pacific on the
pod, so a step's name goes on from there. The steps, each a file of pacific/ whose own words tell it:

  fetch    the series ISS064-E-2932 to 2942, NASA's, free to use with the credit «NASA / JSC, Earth Science and Remote Sensing Unit»
  goes     GOES-17's heights and light of that minute, NOAA's
  match    points the frames share
  bundle   where each frame was taken from, by the points, the orbit and the horizon at once. ISS064-E-2938 is held out: no later step reads it
  sweep    heights in a frame's own view, matched in all the others
  fuse     the heights and the frames' light on the maps' grid
  layers   the high veil told from what lies under it, by how they slide past each other
  sheets   the renderer's own frames of level sheets of known thickness: what light tells which
  state    both layers' columns, first told by the light, with GOES's round them; and by far.py the clouds near the Earth's edge
  refine   the renderer's frame against ISS064-E-2941, TURNS times: relief and thickness set right by what differs

`state` and `refine` lean on the renderer as it stands, so a change of a cloud's light asks for them anew, from `sheets` on.
"""
import glob
import os
import shutil
import subprocess
import sys

HERE = 'films/pictures/pacific/'
ROOM = '/tmp/pacific/'
STEPS = ('fetch', 'goes', 'match', 'bundle', 'sweep', 'fuse', 'layers', 'sheets', 'state', 'refine')
SWEPT = ('2942', '2941', '2940', '2937', '2935')
TURNS = 5
MAPS = ('pacific_clouds.jpg', 'pacific_heights.jpg')


def python(name, *words):
    subprocess.run([sys.executable, f'{HERE}{name}.py', *words], check=True)


def stills(*pairs, wide):
    words = [word for film, picture in pairs for word in (film, picture, '0.5', str(wide))]
    subprocess.run(['node', '.claude/skills/space-scene/scripts/space.mjs', 'still', *words], check=True, stdout=subprocess.DEVNULL)


def worn():
    for name in MAPS:
        shutil.copy(f'{ROOM}maps/{name}', f'films/pictures/{name}')


def step(name):
    if name == 'bundle':
        python(name, 'az=112.8', 'hd=65', 'n=5000', 'l=12', 'h=2', f'{ROOM}series/cams.json')
    elif name == 'sweep':
        python(name, *SWEPT)
    elif name == 'sheets':
        python(name)
        names = sorted(os.path.basename(path)[:-3] for path in glob.glob(f'{ROOM}films/*.js'))
        stills(*[(f'{ROOM}films/{one}.js', f'{ROOM}raw/{one}.png') for one in names], wide=1536)
        for path in glob.glob('films/pictures/x_*.jpg'):
            os.remove(path)
    elif name == 'refine':
        for _ in range(TURNS):
            worn()
            stills((f'{HERE}pose.js', f'{ROOM}raw/pose.png'), wide=3072)
            python(name, f'{ROOM}raw/pose.png')
            python('far', f'{ROOM}raw/pose.png')
        worn()
    elif name == 'state':
        python(name)
        python('far')
    else:
        python(name)


if __name__ == '__main__':
    subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', '--break-system-packages', 'cupy-cuda12x[ctk]', 'opencv-python-headless', 'h5py', 'pillow'], check=True)
    for part in ('series', 'goes', 'maps', 'raw', 'films'):
        os.makedirs(ROOM + part, exist_ok=True)
    first, last = (sys.argv[1:] + [STEPS[0], STEPS[-1]][len(sys.argv) - 1:])[:2]
    for name in STEPS[STEPS.index(first):STEPS.index(last) + 1]:
        print(f'-- {name}', flush=True)
        step(name)
