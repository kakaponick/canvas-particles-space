# High frame rates

`fps` goes up to 240. Web players stop at 60, so a faster film is for a display that fast or for slow
motion: a 120 fps film played at 30 is the scene four times slower.

- The scene is stepped once a frame: the same motion as at 60 fps, with stars and particles born at other
  moments.
- 4K and rates above 60 are encoded on the graphics card too. Through the browser's encoder the quality is
  a quantizer, so the file takes what the picture needs: at the default quality 4K at 60 fps is about 105
  Mbit/s, 4K at 120 about 140, 1080p at 240 about 95. Through ffmpeg it is the quality's bitrate, counted
  for 60 fps and spread over the faster frames.
- A render through the tools streams to the disk, so its size is bound by the disk; only a film saved by
  hand with `download` is put together in the page's memory.
- The stream names the H.264 level it needs (6.0 for 4K at 120 fps, 6.1 at 180). Chrome plays it, though it
  drops frames of 4K at 180 (36 of 363 in two seconds); a television or a phone may stop at level 5.2, so
  check the device the film is for.
