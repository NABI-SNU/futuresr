목표: 모바일 웹 데모(React+TS). 단일 페이지 DemoPage에 3개 모드 탭(Diffusion/Barrier Place-Field/Eigenmode).
상단 AppBar + 하단 BottomSheet(탭/컨트롤) + 중앙 Canvas 렌더.

필수 요구:
- FastAPI 백엔드가 존재하며 session id(sid)를 헤더 X-Session-Id로 전송해야 함.
- 히트맵/모드 데이터는 application/octet-stream으로 받아 Uint16Array로 디코딩.
- HeatmapRenderer는 A/B 버퍼를 유지하고 0.25초 크로스페이드로 전환.
- 장애물 편집: 로컬 obstacle grid에 그린 뒤 Apply 버튼을 누르면 /map/obstacles로 증분 전송.
- Diffusion: /field/diffusion 호출, source는 player cell 또는 탭으로 찍은 cell.
- Place-field: /field/place 호출(벽 반영), 결과 히트맵 표시.
- Eigenmode: /modes?index=i 로 로드(캐시), 표시. Compute 버튼은 /modes/compute 호출.
- UI는 모바일 최적화(버튼 크게, 드래그/탭 입력 우선).

출력:
- src/ 디렉터리 구조 제안
- 주요 파일(App, DemoPage, api client, HeatmapRenderer, controls) 구현 코드
- 더미 엔드포인트 URL은 환경변수 VITE_API_BASE 사용
