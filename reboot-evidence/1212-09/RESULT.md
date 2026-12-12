# 1212-09 dev 확인 (코드 변경 없음)
- 운영 /{ko,en,ja,zh-hans,es,pt-br}/?utm_source=x&utm_medium=social&utm_campaign=1212 : 전부 200
- scripts/r-cta-check.mjs (로컬 dev, 운영 데이터 오염 없음): 12/12 CTA 첫 화면 안, share_cta_click POST 202, readback shareCtaClick 6 -> ALL PASS
- npm test 182 pass / 0 fail (연속 3회). 최초 1회 실행 시 일시 실패 1건(재현 안 됨)
