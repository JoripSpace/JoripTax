CREATE INDEX idx_public_posts_order ON posts(board,display_order,id) WHERE deleted_at IS NULL AND approval_status='approved' AND visibility='public';
CREATE INDEX idx_consultation_recent ON form_submissions(form_id,created_at DESC,id,status);
UPDATE site_settings SET setting_value='["dashboard","users","posts","media","settings","modules","audit","forms"]' WHERE setting_key='enabled_modules';
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('info','기본 정보','첫 번째 글의 전화번호, 주소, 상담 시간과 안내가 홈페이지 전체에 표시됩니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO board_fields(id,board_slug,field_key,field_label,field_type,required,options_json,description,placeholder,sort_order,created_at,updated_at) VALUES
 ('info-phone','info','phone','전화번호','text',1,'[]','','02-000-0000',0,unixepoch()*1000,unixepoch()*1000),
 ('info-address','info','address','주소','text',1,'[]','','',1,unixepoch()*1000,unixepoch()*1000),
 ('info-hours','info','hours','상담 시간','text',0,'[]','','',2,unixepoch()*1000,unixepoch()*1000),
 ('info-notice','info','notice','추가 안내','textarea',0,'[]','한 줄에 하나씩 적습니다.','',3,unixepoch()*1000,unixepoch()*1000),
 ('info-business','info','business','사업자 정보','text',0,'[]','','사업자등록번호 000-00-00000',4,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('info','info-1','조립세무사사무소','','<p>조립세무사사무소</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000);
WITH v(slug,field_id,value_text) AS (VALUES
 ('info-1','info-phone','02-000-0000'),
 ('info-1','info-address','서울특별시 종로구 조립길 12, 2층'),
 ('info-1','info-hours','평일 오전 9시 30분부터 오후 6시까지'),
 ('info-1','info-notice','평일에 오시기 어려우면 토요일로 예약해 주세요'),
 ('info-1','info-business','사업자등록번호 000-00-00000'))
INSERT INTO post_field_values(post_id,field_id,value_text,updated_at) SELECT p.id,v.field_id,v.value_text,unixepoch()*1000 FROM v JOIN posts p ON p.board='info' AND p.slug=v.slug;
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('assets','재산 종류','앞의 8개 글이 감나무에 표시됩니다. 제목은 네 글자 이내, 요약은 감을 눌렀을 때 나오는 설명입니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO board_fields(id,board_slug,field_key,field_label,field_type,required,options_json,description,placeholder,sort_order,created_at,updated_at) VALUES
 ('assets-effect','assets','effect','상속재산 반영','select',1,'["상속재산에 더합니다","상속재산에서 뺍니다"]','','',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('assets','assets-1','집','돌아가신 날의 시가로 계산합니다. 아파트는 비슷한 집의 최근 거래가격이 시가로 쓰일 수 있어, 신고 전에 거래 내역을 확인합니다.','<p>돌아가신 날의 시가로 계산합니다. 아파트는 비슷한 집의 최근 거래가격이 시가로 쓰일 수 있어, 신고 전에 거래 내역을 확인합니다.</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('assets','assets-2','땅','시가가 원칙이고, 거래가 드물어 시가를 알기 어려우면 개별공시지가로 계산합니다. 감정평가를 받는 편이 나은지도 함께 봅니다.','<p>시가가 원칙이고, 거래가 드물어 시가를 알기 어려우면 개별공시지가로 계산합니다. 감정평가를 받는 편이 나은지도 함께 봅니다.</p>',1,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('assets','assets-3','예금','돌아가신 날의 잔액이 들어갑니다. 그 전 1~2년 사이에 큰돈이 빠져나갔다면 어디에 썼는지 설명할 자료가 필요할 수 있습니다.','<p>돌아가신 날의 잔액이 들어갑니다. 그 전 1~2년 사이에 큰돈이 빠져나갔다면 어디에 썼는지 설명할 자료가 필요할 수 있습니다.</p>',2,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('assets','assets-4','보험금','돌아가신 분이 보험료를 냈다면 받은 사람이 자녀여도 상속재산에 들어갑니다. 누가 보험료를 냈는지가 기준입니다.','<p>돌아가신 분이 보험료를 냈다면 받은 사람이 자녀여도 상속재산에 들어갑니다. 누가 보험료를 냈는지가 기준입니다.</p>',3,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('assets','assets-5','주식','상장주식은 돌아가신 날 앞뒤 두 달씩, 넉 달 동안의 종가 평균으로 계산합니다. 하루 시세로 정하지 않습니다.','<p>상장주식은 돌아가신 날 앞뒤 두 달씩, 넉 달 동안의 종가 평균으로 계산합니다. 하루 시세로 정하지 않습니다.</p>',4,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('assets','assets-6','퇴직금','회사가 유족에게 지급하는 퇴직금도 상속재산으로 봅니다. 국민연금의 유족연금처럼 빠지는 것도 있어 종류를 나눠 확인합니다.','<p>회사가 유족에게 지급하는 퇴직금도 상속재산으로 봅니다. 국민연금의 유족연금처럼 빠지는 것도 있어 종류를 나눠 확인합니다.</p>',5,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('assets','assets-7','증여','돌아가시기 전 10년 안에 상속인에게 준 재산은 다시 더합니다. 상속인이 아닌 사람에게 준 재산은 5년까지 봅니다.','<p>돌아가시기 전 10년 안에 상속인에게 준 재산은 다시 더합니다. 상속인이 아닌 사람에게 준 재산은 5년까지 봅니다.</p>',6,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('assets','assets-8','빚','대출, 전세보증금, 밀린 세금은 상속재산에서 뺍니다. 돌아가신 분이 갚아야 할 돈이었다는 자료가 있어야 합니다.','<p>대출, 전세보증금, 밀린 세금은 상속재산에서 뺍니다. 돌아가신 분이 갚아야 할 돈이었다는 자료가 있어야 합니다.</p>',7,'published',1,unixepoch()*1000,unixepoch()*1000);
WITH v(slug,field_id,value_text) AS (VALUES
 ('assets-1','assets-effect','상속재산에 더합니다'),
 ('assets-2','assets-effect','상속재산에 더합니다'),
 ('assets-3','assets-effect','상속재산에 더합니다'),
 ('assets-4','assets-effect','상속재산에 더합니다'),
 ('assets-5','assets-effect','상속재산에 더합니다'),
 ('assets-6','assets-effect','상속재산에 더합니다'),
 ('assets-7','assets-effect','상속재산에 더합니다'),
 ('assets-8','assets-effect','상속재산에서 뺍니다'))
INSERT INTO post_field_values(post_id,field_id,value_text,updated_at) SELECT p.id,v.field_id,v.value_text,unixepoch()*1000 FROM v JOIN posts p ON p.board='assets' AND p.slug=v.slug;
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('steps','진행 순서','제목과 요약이 순서대로 번호와 함께 표시됩니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('steps','steps-1','상담','가족관계와 재산을 듣고 신고가 필요한지부터 말씀드립니다.','<p>가족관계와 재산을 듣고 신고가 필요한지부터 말씀드립니다.</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('steps','steps-2','재산 확인','예금, 부동산, 보험, 빚을 조회하고 10년 안의 증여도 살핍니다.','<p>예금, 부동산, 보험, 빚을 조회하고 10년 안의 증여도 살핍니다.</p>',1,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('steps','steps-3','나누는 방법 비교','배우자와 자녀의 몫에 따라 달라지는 세금을 표로 보여 드립니다.','<p>배우자와 자녀의 몫에 따라 달라지는 세금을 표로 보여 드립니다.</p>',2,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('steps','steps-4','신고와 사후 대응','신고서를 내고, 세무서의 확인 요청까지 이어서 맡습니다.','<p>신고서를 내고, 세무서의 확인 요청까지 이어서 맡습니다.</p>',3,'published',1,unixepoch()*1000,unixepoch()*1000);
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('fees','비용','제목은 업무 이름, 요약은 조건, 금액 항목은 오른쪽에 표시됩니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO board_fields(id,board_slug,field_key,field_label,field_type,required,options_json,description,placeholder,sort_order,created_at,updated_at) VALUES
 ('fees-price','fees','price','금액','text',1,'[]','','110,000원',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('fees','fees-1','방문 상담','50분, 신고를 맡기시면 차감','<p>50분, 신고를 맡기시면 차감</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('fees','fees-2','상속세 신고','재산 10억 원 이하','<p>재산 10억 원 이하</p>',1,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('fees','fees-3','증여세 신고','한 건 기준','<p>한 건 기준</p>',2,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('fees','fees-4','상속 미리 준비하기','가족 재산 정리와 세금 비교','<p>가족 재산 정리와 세금 비교</p>',3,'published',1,unixepoch()*1000,unixepoch()*1000);
WITH v(slug,field_id,value_text) AS (VALUES
 ('fees-1','fees-price','110,000원'),
 ('fees-2','fees-price','2,200,000원부터'),
 ('fees-3','fees-price','330,000원부터'),
 ('fees-4','fees-price','상담 후 안내'))
INSERT INTO post_field_values(post_id,field_id,value_text,updated_at) SELECT p.id,v.field_id,v.value_text,unixepoch()*1000 FROM v JOIN posts p ON p.board='fees' AND p.slug=v.slug;
INSERT INTO forms(id,slug,title,description,kind,fields_json,consent_text,enabled,created_at,updated_at) VALUES('consultation','consultation','상담 신청','남겨 주신 번호로 평일 안에 전화드립니다. 서류는 아직 준비하지 않으셔도 됩니다.','consultation','[{"key":"name","label":"이름","type":"text","required":true},{"key":"phone","label":"전화번호","type":"tel","required":true},{"key":"topic","label":"상담할 일","type":"select","required":true,"options":["상속세 신고","증여세 신고","상속 미리 준비하기","아직 잘 모르겠습니다"]},{"key":"time","label":"통화하기 편한 시간","type":"select","required":true,"options":["오전","오후"]},{"key":"message","label":"미리 알려 주실 내용","type":"textarea","required":false}]','이름, 전화번호, 문의 내용을 상담 안내에 사용하는 데 동의합니다.',1,unixepoch()*1000,unixepoch()*1000);
