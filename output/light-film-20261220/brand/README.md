# 디에프코리아 회사 소개 영상

새로 렌더링한 3D 장면과 자사 흰색 로고를 이용한 21초 영상이다. 공용부와 산업 공간을 위한 LED 조명, 몰드바와 벽부등, 킨다의 구역별 조명 제어를 소개한다. 영상 속 공간은 설명을 위해 만든 가상 공간이다.

## 재생성

macOS의 명령줄 개발 도구, Apple SD Gothic Neo 및 FFmpeg(libx264)가 필요하다. 먼저 상위 폴더에서 `bash render.sh`를 실행해 원본 `/tmp/dfk-redesign/master.mp4`를 만든 후 이 폴더에서 `bash build.sh`를 실행한다. 다른 위치에 있는 같은 원본은 `bash build.sh /path/to/master.mp4`로 지정할 수 있다.

- `Titles.mm`은 첫 540프레임에 자막과 명암을 합성한 뒤 공식 로고가 있는 마지막 장면까지 총 630프레임을 만든다.
- `Score.cpp`는 48kHz 스테레오 반주와 잔향을 직접 합성한다. 외부 음원이나 샘플은 사용하지 않는다.
- `build.sh`는 H.264와 AAC를 MP4로 인코딩하고 전체 디코딩을 확인한 다음 `led-lighting-website/public/videos/dfk-brand-film.mp4`로 저장한다.
- `frames.jpg`는 장면별 자막과 로고를 확인하기 위한 네 컷이다.
