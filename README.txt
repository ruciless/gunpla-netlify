건담 & 프라모델 컬렉션 - Netlify Blobs 저장 버전

파일 구성
- index.html
- netlify.toml
- package.json
- netlify/functions/inventory.mjs

설치/배포
1. 기존 gunpla-netlify 저장소의 파일을 백업합니다.
2. 이 패키지의 파일과 폴더를 저장소 루트에 업로드/덮어씁니다.
3. Netlify 사이트의 Project configuration > Environment variables 에서
   INVENTORY_ACCESS_KEY 라는 변수를 추가합니다.
   값은 본인이 정한 길고 임의적인 비밀번호(최소 24자 권장)로 설정합니다.
4. 저장 후 새 배포를 실행합니다. package.json이 @netlify/blobs를 설치하고,
   Netlify Function이 site-wide Netlify Blobs 저장소를 사용합니다.
5. 배포된 앱을 열어 상단 'Netlify 클라우드 저장'의 접속 키에
   3번에서 설정한 값과 똑같은 값을 넣고 '키 저장'을 누릅니다.

데이터 처리
- 목록/등급의 주 저장 위치는 Netlify Blobs 입니다.
- 기존 브라우저 localStorage에 남아 있는 목록은 클라우드 저장소가 비어 있을 때
  최초 데이터로 한 번 업로드하도록 설계했습니다.
- 이후 목록 변경은 Netlify Function으로 자동 저장됩니다.
- localStorage에는 접속 키만 저장하며, 프라모델 목록/등급은 저장하지 않습니다.

주의
- 기존 Netlify 사이트가 크레딧 소진 상태라면 배포/Function 실행이 제한될 수 있습니다.
- 이 저장소는 단일 사용자용 간단한 컬렉션 저장소입니다. 동시 다중 사용자 편집은
  마지막 저장이 우선되는 방식입니다.
- 기존 데이터가 다른 브라우저에만 남아 있다면 그 브라우저에서 최초 연결을 진행해야
  해당 목록을 Netlify Blobs로 이전할 수 있습니다.
