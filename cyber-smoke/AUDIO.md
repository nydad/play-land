# 소리 제작 기록

브라우저에서 재생하는 짧은 MP3 녹음 열 개를 `dist/client/assets/room-audio.js`에 넣었습니다. 파일로 게임을 열어도 별도 요청 없이 재생됩니다. 원본은 모두 Freesound에서 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)으로 공개된 녹음입니다.

| 게임에서 들리는 소리 | 원본 녹음 | 편집 |
| --- | --- | --- |
| 들숨과 날숨 | [giddster · Breathing, calm, mouth exhale](https://freesound.org/people/giddster/sounds/336532/) | 저역 잡음을 줄이고 서로 다른 다섯 구간의 속도와 음량을 조정했습니다. |
| 불씨와 호흡의 질감 | [ATP2-kh · Cigarette drag embers crackle](https://freesound.org/people/ATP2-kh/sounds/853043/) | 들숨에 종이 타는 고역을 작게 섞고 날숨 첫 부분에 숨이 빠지는 소리를 더했습니다. |
| 라이터 | [Aurelon · Zippo opening, lighting and closing](https://freesound.org/people/Aurelon/sounds/842328/) | 뚜껑 열기, 점화, 닫기를 따로 잘라 동작에 맞췄습니다. |
| 을지로의 비 | [unfa · Slowly Raining Loop](https://freesound.org/people/unfa/sounds/177479/) | 23.55초 분량으로 앞뒤를 겹쳐 반복합니다. |
| 요트와 해변의 물결 | [richardemoore · WavesOnTheShore](https://freesound.org/people/richardemoore/sounds/260263/) | 물이 부딪히는 소리의 저역을 정리하고 두 장소의 재생 속도와 바람 소리를 다르게 조절했습니다. |

라디오 네 곡과 나머지 효과음은 `dist/client/sound.js`의 Web Audio 코드가 재생합니다. 녹음에 마이크 접근 권한은 필요하지 않습니다.
