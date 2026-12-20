# 디에프코리아 회사 소개 영상

빛의 물결과 LED 소자를 지나 몰드바를 따라 지하 주차장으로 이동한다. 주차장등과 킨다 조명 제어를 소개하고 공식 컬러 로고로 마친다. 공간과 조명은 제품의 용도를 설명하기 위해 만든 3D 연출이다. 실제 시공 현장이나 조도 측정 결과를 보여주는 영상은 아니다.

## 재생성

macOS에서 Metal을 지원하는 GPU, 명령줄 개발 도구, Apple SD Gothic Neo, FFmpeg(libx264)와 ffprobe가 필요하다. 상위 폴더에서 `bash render.sh`를 실행하면 `/tmp/dfk-redesign`에 원본을 렌더링하고 `led-lighting-website/public/videos`의 영상을 갱신한다. 기존 `shot0.mp4`, `shot1.mp4`, `shot2.mp4`, `travel.mp4`가 있으면 `bash render.sh --edit`로 편집부터 다시 실행할 수 있다.

- `journey.mp4`와 `journey-mobile.mp4`는 몰드바와 주차장등을 담은 12초 연속 장면이다. 역방향 스크롤을 위해 B 프레임 없이 6프레임마다 키 프레임을 넣는다. 대체 이미지는 각각 0.05초, 10.5초 지점에서 추출한다.
- `light-space.mp4`와 `light-space-mobile.mp4`는 무음으로 반복하는 27초 영상이다. 11.7초부터 몰드바 끝단을 보여주고 12.5초부터 카메라가 전진한다. 22.5초부터 복도로 전환한다. 마지막 20프레임은 첫 장면으로 이어진다.
- `dfk-brand-film.mp4`는 30초 H.264와 AAC 영상이다. 별도로 편집한 27초 원본 `master.mp4`는 반복 없이 복도에서 끝난다. 이 폴더에서 `bash build.sh`를 실행하면 원본에 자막, 로고와 음악을 합성하고 전체 디코딩을 검사한다. 다른 원본 경로는 `bash build.sh /path/to/master.mp4`로 지정한다.

## 제작 파일

- `Titles.mm`은 첫 810프레임에 자막과 명암을 합성하고 마지막 90프레임에 회사명을 담은 로고 화면을 넣는다. `company_logo_clear.png`는 디에프코리아 서류 폴더의 투명 배경 컬러 원본이다. 가로와 세로를 각각 3분의 1로 축소해 사용한다.
- `Score.cpp`는 48kHz 스테레오 반주와 잔향을 합성한다. 외부 음원이나 샘플은 사용하지 않는다.
- `frames.jpg`는 영상에서 추출한 장면별 자막과 로고 확인용 여섯 컷이다.
