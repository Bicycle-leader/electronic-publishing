"use strict";

(() => {
  // Each group contrasts four related concepts. The aliases match the archive's own topic index.
  const groups = [
    [
      ["ISBN","ISBN|국제표준도서번호","단행본을 유통하기 위해 특정 판과 제품 형태에 붙이는 국제표준 식별 번호다."],
      ["ISSN","ISSN|국제표준연속간행물번호","같은 표제로 이어서 발행되는 잡지·학술지 같은 연속간행물을 식별한다."],
      ["DOI","DOI|디지털 객체 식별|디지털 객체의 식별","논문 등 디지털 객체에 지속적인 식별자를 부여한다. 등록된 연결 정보를 갱신하면 자료의 위치가 바뀌어도 찾을 수 있다."],
      ["바코드","바코드|바 코드","서로 다른 두께와 간격의 막대 등으로 정보를 표시해 스캐너로 상품 코드를 읽게 한다."]
    ], [
      ["판매시점정보관리(POS)","POS|판매시점","서점 계산대에서 판매가 일어날 때 품목과 수량을 기록해 재고·재주문 자료를 만든다."],
      ["부가가치통신망(VAN)","VAN|부가가치통신망|출판 주문망","출판사와 유통업체 등 여러 거래처의 주문·재고 자료를 중계하고 처리하는 통신망이다."],
      ["위탁판매","위탁판매|위탁 판매","서점에 책을 맡기고 실제 판매분을 기준으로 정산하는 거래 형태다."],
      ["직거래","직거래|직접 유통","도매상이나 소매상 등 중간 경로를 생략하고 생산자가 구매자에게 직접 판매한다."]
    ], [
      ["판","판과 쇄|판·쇄|판권 표기|개정판","책의 내용을 실질적으로 개정해 이전 내용과 구분할 때 새로 세는 발행 단위다."],
      ["쇄","인쇄 차수|같은 판의 인쇄","같은 판의 책을 수요에 따라 다시 찍을 때 증가하는 인쇄 차수다."],
      ["권","분권|전집의 권","여러 책으로 나눈 저작에서 각각의 물리적인 책 한 단위를 센다."],
      ["호","호수|발행 호","잡지 등 연속간행물이 차례로 발행될 때 각 발행분을 구분하는 단위다."]
    ], [
      ["판권면","판권면|간기면|판권지","발행일, 발행처, 저작권 등 책의 제작·발행 정보를 모아 싣는 지면이다."],
      ["차례","목차|차례의","장의 제목을 읽는 순서대로 나열해 각 부분의 시작 쪽을 알려 준다."],
      ["색인","색인의|찾아보기","본문에 흩어진 개념이나 인명을 일정한 순서로 정리하고 해당 쪽을 연결한다."],
      ["범례","범례","약어·기호·표기 체계를 어떻게 해석하는지 본문을 읽기 전에 안내한다."]
    ], [
      ["행간","행간|줄 사이 간격","여러 줄을 조판할 때 위아래 줄 사이의 간격을 조정하는 항목이다."],
      ["자간","자간|글자 사이 간격","글자와 이웃한 글자 사이의 가로 간격을 조정하는 항목이다."],
      ["행장","행장|한 줄의 길이","단이나 판면 안에서 한 줄에 글자가 들어가는 가로 길이다."],
      ["단간","단간|단 사이 여백|단 사이의 간격","다단 편집에서 이웃하는 두 본문 단 사이에 두는 빈 공간이다."]
    ], [
      ["세리프","세리프|획 끝 장식","라틴 활자에서 주된 획 끝에 덧붙는 작은 돌기나 장식을 가리킨다."],
      ["베이스라인","베이스라인|기준선","라틴 문자를 조판할 때 글자 몸체가 놓이는 기준이 되는 가상의 선이다."],
      ["엑스하이트","엑스하이트|엑스 하이트|x-height","소문자 x로 대표되는 소문자 몸통 부분의 높이다."],
      ["디센더","디센더|하강부","소문자 g나 p처럼 글자의 일부가 기준선 아래까지 내려오는 부분이다."]
    ], [
      ["그리드","그리드|격자 체계","여러 지면에서 본문·제목·사진의 위치를 일관되게 결정하도록 기준선과 칸을 설정한다."],
      ["트리밍","트리밍|크롭|크로핑","사진의 주변부를 잘라 내고 사용할 영역만 선택해 시선과 구도를 조정한다."],
      ["캡션","캡션|도판의 설명|도판 설명|도판에 붙","사진이나 그림 곁에 짧은 문장을 붙여 독자가 대상과 상황을 알아보게 한다."],
      ["면주","면주|러닝 헤드","장 제목이나 책 이름 등을 여러 쪽의 정해진 머리 또는 가장자리 위치에 반복해서 표시한다."]
    ], [
      ["픽셀","픽셀|화소|비트맵의 최소","디지털 래스터 그림을 행과 열로 나눌 때 색상값을 갖는 한 격자 칸이다."],
      ["PPI","PPI|이미지의 공간 해상도","디지털 이미지를 일정 크기로 배치할 때 1인치 길이에 놓이는 화소 수를 나타낸다."],
      ["DPI","DPI|출력 해상도","출력 장치가 1인치 길이에 표현할 수 있는 기록점의 밀도를 나타낸다."],
      ["LPI","LPI|망점 선수|망선 수|망점선수","전통적인 망점 인쇄에서 1인치 길이에 배열되는 망선의 수를 나타낸다."]
    ], [
      ["벡터 그래픽","벡터|도형 정보|기하 도형","점의 좌표, 곡선과 도형의 수학적 경로를 기록하므로 확대해도 윤곽을 다시 계산할 수 있다."],
      ["래스터 그래픽","래스터|비트맵","색값을 가진 격자 배열로 이미지를 저장하므로 과도하게 확대하면 각 칸의 경계가 드러난다."],
      ["레이어","레이어","다른 이미지 요소와 독립적으로 이동하거나 편집할 수 있도록 작업 평면을 겹쳐 둔다."],
      ["알파 채널","알파 채널|알파채널","각 화소의 색 채널과 별도로 불투명도 정보를 저장해 투명한 배경이나 부드러운 합성을 구현한다."]
    ], [
      ["HTML","HTML|웹 문서의 마크업","제목·문단·링크 같은 웹 문서의 구조를 요소와 태그로 표시한다."],
      ["CSS","CSS|스타일 시트|스타일시트","여러 웹 문서에 적용할 글꼴, 여백, 색과 배치 규칙을 지정한다."],
      ["PDF","PDF|페이지 배포 형식","문서를 다른 환경에서 보거나 출력할 때 제작자가 정한 페이지의 배치와 모양을 유지하도록 저장한다."],
      ["EPUB","EPUB|리플로|가변 판형 전자책","전자책의 내용 문서·목차·이미지·메타데이터를 표준 패키지에 묶으며 가변 레이아웃을 지원한다."]
    ], [
      ["JPEG","JPEG|JPG","일반적인 사진 파일에서 압축률을 조정해 화질과 용량을 절충하는 손실 압축 형식이다."],
      ["PNG","PNG","래스터 그래픽을 무손실로 압축하며 알파 채널로 반투명 경계를 표현할 수 있다."],
      ["GIF","GIF","한 프레임에서 최대 256색의 색상표를 쓰고 여러 프레임을 순서대로 보여 줄 수 있다."],
      ["SVG","SVG","XML 기반의 마크업으로 좌표와 경로를 기술해 웹에서도 선명하게 확대되는 도형을 만든다."]
    ], [
      ["FTP","FTP|파일 전송 규약","네트워크의 서버와 클라이언트 사이에서 파일을 올리고 내려받기 위한 전송 규약이다."],
      ["HTTP","HTTP|하이퍼텍스트 전송","브라우저와 웹 서버가 문서 등 자원을 요청하고 응답하는 데 쓰는 규약이다."],
      ["SMTP","SMTP","전자우편을 발신하거나 메일 서버 사이에서 전달하는 데 쓰는 규약이다."],
      ["DNS","DNS|도메인 이름","사람이 쓰는 도메인 이름을 조회해 서버의 IP 주소 등 필요한 정보를 얻는다."]
    ], [
      ["가산 혼합","가산혼합|가산 혼합|가법혼합|빛의 삼원색|빛의 보색|빛의 합","화면처럼 빨강·초록·파랑의 빛을 겹친다. 세 빛을 적절한 세기로 모두 겹치면 흰빛에 가까워진다."],
      ["감산 혼합","감산혼합|감산 혼합|감법혼합|색료 혼합|색료의 삼원색","투명한 시안·마젠타·노랑 색료를 겹쳐 입사광에서 흡수되는 파장 성분을 늘린다."],
      ["병치 혼합","병치|병렬 혼합","작은 색점을 물리적으로 섞지 않고 나란히 배치해 멀리서 볼 때 중간색처럼 느끼게 한다."],
      ["회전 혼합","회전 혼합|회전혼합|회전 원판","여러 색으로 나눈 원판을 빠르게 돌려 눈에 차례로 들어오는 자극을 하나의 색처럼 느끼게 한다."]
    ], [
      ["색상","먼셀의 색상|먼셀 5YR|색상환|기본 빨강","빨강·노랑·초록 등 색의 종류를 구별하며 먼셀 기호에서는 H로 나타낸다."],
      ["명도","명도|밝고 어두","색의 밝고 어두운 정도를 나타낸다. 먼셀 표기에서는 색상 뒤, 빗금 앞에 그 값을 쓴다."],
      ["채도","채도|먼셀 표기의 C|색의 선명","같은 명도에서 무채색으로부터 얼마나 선명하게 떨어져 있는지를 나타낸다."],
      ["색온도","색온도","광원의 색 기미를 흑체 복사의 색과 견주어 켈빈 단위로 나타낸다."]
    ], [
      ["평판","평판|리소그래피|석판","화선부와 비화선부가 거의 같은 높이에 있다. 전통적인 습식 공정은 두 부분의 물·잉크 친화성 차이를 이용한다."],
      ["볼록판","볼록판|활판|플렉소|목판","판의 높게 솟은 화선부에 잉크를 묻혀 기재에 옮기는 판식이다."],
      ["오목판","오목판|그라비어|요판","판면보다 낮은 홈이나 셀에 잉크를 채우고 윗면의 잉크를 닦은 뒤 홈에 남은 잉크를 옮긴다."],
      ["공판","공판|스크린 판식|스크린 인쇄|스크린인쇄","그림이 생길 위치에서 잉크가 망이나 판의 뚫린 부분을 통과해 기재에 도달한다."]
    ], [
      ["판통","판통|판동|판 원통","오프셋 기계에서 인쇄판을 장착해 잉크 화상을 다음 원통으로 넘기는 원통이다."],
      ["블랭킷통","블랭킷|블랭켓|고무통","고무포를 감아 판의 화상을 먼저 받은 뒤 용지에 다시 옮기는 중간 원통이다."],
      ["압통","압통|압동","용지의 뒷면을 지지하면서 맞은편 원통과 인쇄에 필요한 압력을 만든다."],
      ["습수 롤러","습수 롤러|축임 롤러|물축임|습수 공급|몰턴","습식 오프셋에서 판의 비화선부가 잉크를 받지 않도록 판면에 얇은 물막을 공급한다."]
    ], [
      ["스퀴지","스퀴지|스퀴즈","스크린 망판을 따라 움직이는 날로 잉크를 밀어 화선부의 열린 망을 통과시킨다."],
      ["닥터 블레이드","닥터|독터|닥타","그라비어 인쇄에서 통의 표면 잉크를 긁어 내어 움푹 파인 셀 안에 잉크가 남게 한다."],
      ["그리퍼","그리퍼|종이 물림|그리퍼 패드","매엽 인쇄기에서 종이 앞 가장자리를 잡고 일정한 위치로 운반·인계한다."],
      ["에어 세퍼레이터","송풍 분리|에어 세퍼레이터|공기 분리","급지 더미에 바람을 불어 겹쳐 있는 윗장을 분리하기 쉽게 한다."]
    ], [
      ["CTP","CTP|직접 제판|직접제판|필름을 거치지","디지털 출력 데이터를 중간 필름 없이 인쇄판에 직접 기록한다."],
      ["CTF","CTF|필름 출력","디지털 지면 데이터를 이미지세터로 필름에 기록하고 이 필름을 제판에 사용한다."],
      ["DTP","DTP|탁상출판|탁상 출판","개인용 컴퓨터의 지면 편집 소프트웨어에서 글과 그림을 배치해 출판물을 제작한다."],
      ["CEPS","CEPS|전자 색분해|전자색분해","컬러 원고를 디지털로 색분해·수정·합성해 제판용 화상을 만드는 영상 처리 시스템이다."]
    ], [
      ["트래핑","트래핑|트래핑 처리|색판 사이의 흰 틈","인접한 두 색판의 경계를 조금 겹쳐 작은 가늠 오차가 생겨도 흰 종이가 드러나지 않게 한다."],
      ["터잡기","터잡기|면배열|면 배열|쪽 배열|대수에 맞춘 배열","전지에 여러 쪽을 배치할 때 인쇄·접지·재단을 거치면 쪽 순서와 방향이 맞도록 정한다."],
      ["분판","분판|색 분해|색분해","원고의 색을 인쇄에 쓸 잉크별 화상으로 나누어 각각의 판 데이터를 만든다."],
      ["교정","교정쇄|인쇄교정|색 교정|컬러 교정","본생산 전에 시험 출력물을 원고나 기준과 비교해 문자·색·배치 등을 확인한다."]
    ], [
      ["피킹","피킹|뜯김|종이 뜯","인쇄 접촉면이 떨어질 때 잉크의 당기는 힘으로 종이 표면의 섬유나 도공층이 뜯긴다."],
      ["초킹","초킹|가루 묻어|비이클 과흡수|파우더링","잉크의 안료가 인쇄면에 충분히 고정되지 않아 마른 뒤 문지를 때 가루처럼 묻어난다."],
      ["뒤묻음","뒤묻음|뒷묻음","아직 마르지 않은 인쇄면의 잉크가 위에 쌓인 다음 종이의 뒷면으로 옮겨 붙는다."],
      ["유화","유화|에멀션","습식 오프셋 작업에서 습수와 잉크가 섞여 한 쪽이 미세한 방울 형태로 다른 쪽에 분산된다."]
    ], [
      ["비히클","비히클|비이클|베히클","인쇄 잉크에서 안료를 분산·운반하고 인쇄 후에는 기재에 고정하는 매질이다."],
      ["안료","안료|착색제","잉크의 매질에 녹지 않고 미세 입자로 분산되어 색을 부여하는 재료다."],
      ["건조제","건조제|드라이어","건성유를 쓰는 잉크에서 산화 중합에 의한 피막 형성을 촉진하도록 넣는 보조제다."],
      ["용제","용제|솔벤트","성분을 녹이거나 유동성을 조절하며 증발 건조형 잉크에서는 인쇄 뒤 공기 중으로 날아가는 액체다."]
    ], [
      ["평활도","평활도|매끄러움","용지 표면의 미세한 요철이 얼마나 적은지 평가해 판·블랭킷과의 접촉 상태를 판단한다."],
      ["불투명도","불투명도|뒤비침|뒷비침","양면 인쇄할 때 반대쪽 글자나 그림이 종이를 통해 얼마나 가려지는지 나타내는 광학적 성질이다."],
      ["내절도","내절도|내절강도|접힘 강도","용지를 같은 선을 따라 반복해서 접고 펴도 끊어지지 않고 견디는 정도다."],
      ["평량","평량|면적당 무게|면적당 질량","종이의 단위 면적당 질량으로 용지가 1제곱미터일 때의 그램 수로 나타낸다."]
    ], [
      ["사이징","사이징|사이즈제|내첨 사이즈","종이에 물이나 수성 잉크가 지나치게 침투하고 번지는 것을 억제하는 처리다."],
      ["캘린더링","캘린더|캘린더링|광택 롤","종이를 롤 사이로 통과시켜 압력을 가함으로써 표면을 매끄럽게 다듬는 공정이다."],
      ["도공","도공지|도공층|도공 공정","종이 표면에 안료와 바인더 등을 포함한 혼합액을 발라 인쇄할 면층을 만든다."],
      ["조습","조습|용지의 습도","용지를 인쇄실 환경과 평형에 가까운 수분 상태로 맞추어 치수 변화와 급지 불량을 줄인다."]
    ], [
      ["정합","정합|쪽맞추기|대수의 정리|쪽순 맞추기","접은 대나 낱장을 완성 책의 쪽 순서에 맞춰 한 책분씩 모은다."],
      ["접지","접지 작업|접지 방식|접지 순서","인쇄한 큰 종이를 정해진 선과 순서대로 접어 여러 쪽을 가진 대를 만든다."],
      ["재단","재단|다듬재단","칼날로 종이의 가장자리를 잘라 작업 또는 완성에 필요한 규격을 맞춘다."],
      ["배킹","배킹|책등의 어깨","양장 제책에서 책몸 등 양옆에 표지판이 들어갈 어깨를 잡아 준다."]
    ], [
      ["무선철","무선철|무선 제책|무선제책","책등 쪽을 가공하고 접착제를 발라 실이나 철사 없이 속장과 표지를 결합한다."],
      ["중철","중철|가운데매기","접은 대의 중심 접힘선을 따라 철사를 박아 얇은 책자를 묶는다."],
      ["실매기","실매기|실철|사철","접은 대의 등 쪽을 실로 꿰어 책몸을 만든다."],
      ["링 제책","링 제책|링제본|링 제본","속장 가장자리에 구멍을 뚫고 고리나 코일을 끼워 낱장을 연결한다."]
    ], [
      ["pH","pH|산도|산성도|수소 이온|리트머스","수용액에서 수소 이온 활동도를 바탕으로 산성과 알칼리성의 정도를 나타내는 척도다."],
      ["점도","점도|점성","액체의 층들이 서로 다른 속도로 움직일 때 흐름에 저항하는 정도다."],
      ["표면장력","표면장력|계면장력","액체의 자유 표면이 수축하려는 성질을 경계선의 단위 길이에 작용하는 힘으로 나타낸다."],
      ["전기전도도","전기전도도|전도도|전도율","액체에서 전하가 얼마나 잘 이동하는지 나타내며 습수에 녹은 이온 성분 변화의 지표로 쓸 수 있다."]
    ]
  ];

  groups.push(
    [
      ["636 × 939 mm","국전지 치수|국전지 규격|국전지의 규격","국내 출판 인쇄에서 쓰는 국전지의 대표적인 전지 치수다."],
      ["788 × 1,091 mm","사륙전지|4·6전지","국내 출판 인쇄에서 쓰는 사륙전지의 대표적인 전지 치수다."],
      ["210 × 297 mm","A4의 규격|A4 치수|A4의 크기","국제 A 계열 중 사무용 복사 용지로 널리 사용하는 A4 한 장의 완성 치수다."],
      ["148 × 210 mm","A5의 규격|A5 치수|A5의 크기","A4를 긴 변의 중간에서 반으로 나눈 국제 A5 한 장의 완성 치수다."]
    ], [
      ["1/72인치","포인트 환산|포인트의 크기|포인트의 길이|1포인트","데스크톱 출판에서 활자 크기를 지정하는 1포인트의 길이다."],
      ["1/6인치","파이카의 크기|파이카의 길이|1파이카","12 DTP 포인트를 묶은 1파이카의 길이다."],
      ["1/2인치","36포인트|36 포인트","DTP에서 36포인트로 지정한 글자 크기의 명목상 길이다."],
      ["1인치","72포인트|72 포인트","DTP에서 72포인트로 지정한 글자 크기의 명목상 길이다."]
    ], [
      ["전류","전류 구하기|전류와 사용 시간|전류의 단위","도선의 한 단면을 단위 시간에 통과하는 전하량이며 암페어로 표시한다."],
      ["전압","분압|전압 강하|전압 계산","회로의 두 지점 사이의 전위차이며 볼트로 표시한다."],
      ["저항","저항의 합|직렬저항|병렬저항|합성 저항","전류의 흐름을 방해하는 정도이며 옴으로 표시한다."],
      ["전력","소비 전력|소비전력|전력의 단위","단위 시간에 전기 에너지를 소비하거나 공급하는 양이며 와트로 표시한다."]
    ], [
      ["동시 대비","동시대비|동시 대비|배경에 따른 회색|명도대비","같은 색의 패치도 바라보는 순간 주변에 놓인 색이 달라지면 다르게 느껴지는 현상이다."],
      ["계시 대비","계시대비|계시 대비|연속대비|잔상","한 색을 본 뒤 시선을 다른 곳으로 옮겼을 때 앞의 자극이 뒤에 보는 색에 영향을 준다."],
      ["색의 항상성","색의 항상성|색채 항상성|지각의 항상성","조명이 어느 정도 달라져도 익숙한 물체의 색을 비슷하게 지각하는 경향이다."],
      ["면적 효과","면적 효과|면적효과","같은 색을 사용해도 표시되는 넓이에 따라 색의 인상이 달라지는 현상이다."]
    ]
  );

  const letters = text => String(text).toLocaleLowerCase().replace(/[^가-힣a-z0-9]/g,"");
  const sentenceEnd = /(?<=[.!?。])\s+/;
  const sourceTalk = /[①②③④]|정답|오답|게시|기출|원자료|원문|시험에|시험은|출제|복원|수험|채점|자료마다|보류|보기|보기를|문항|도판에서|도판은|제시된|제시한|문제의|선택지|표기가|표기 오류|통상 답|출처|정오표|사진이 없어|그림이 없|그림에서|이 그림|그림은|세 번째|네 번째/;
  const pointing = /^(?:해당|다른|역시|그 자체|그 결과|반대로|따라서|그래서|그러므로|이것|이는|그것|다만|다시 말해|이 경우|이때|제시|둘 다|여기서|이처럼|앞의|후자는|전자는)/;
  const weakLine = /해당하지 않|반대다|부적절하다|방향이 반대|성립하지 않|아니다|옳지 않|잘못이다|직접 관련이 없|근거가 없|볼 수 없|구별한다|구별된다/;
  const excludedWords = new Set(["구분","구별","역할","정도","목적","이용","비교","원리","특성","경우","주요","기능","방법","특징","기준","조건","효과","정의","요소","관계","단계","과정","방식","항목","종류","공정","쓰임","부분","상태","것이","것을","한다","있다","인쇄","출판","용지","지면","사용","제작","작업","전자","종이","디지털","이미지","변화","종류별"]);
  function words(value) {
    const tokens = String(value).toLowerCase().match(/[a-z][a-z0-9+-]*|[가-힣]{2,}|\d+(?:\.\d+)?/g) || [];
    return [...new Set(tokens.map(s => s.length>=3 ? s.replace(/(?:에서|으로|으로는|에는|하는|하기|의|과|와|이|가|을|를|에|는|은)$/,"") : s).filter(s=>s.length>=2 && !excludedWords.has(s)))];
  }
  function hash(text) {
    let value = 2166136261;
    for (let i=0;i<text.length;i++) value=Math.imul(value ^ text.charCodeAt(i),16777619);
    return value>>>0;
  }
  function shuffleChoices(items,key) {
    const positions=items.map((v,i)=>({v,correct:i===0,order:hash(key+"|"+v.label)})).sort((a,b)=>a.order-b.order);
    return {choices:positions.map(x=>x.v.label),answer:positions.findIndex(x=>x.correct),why:positions.map(x=>x.v.why)};
  }
  const lexicon=groups.flatMap(group=>group.map(([label,alias,why])=>({label,keys:alias.split("|").map(letters),why,group})));
  function labelOf(text) {
    return (text || "").replace(/^기출의\s*|^기출\s+/,"").replace(/과 출처 정답|과 보기 오류/g,"").replace(/기출상\s*/g,"").replace(/보기의 장치명/g,"장치의 명칭").replace(/누락 도판과 줄바꿈 정답/g,"줄바꿈 교정").replace(/단기 기획 문항의 표기 차이/g,"단기 출판 기획").replace(/흰색 혼합의 복수 정답/g,"흰색을 더했을 때의 변화").trim();
  }
  function matchTerm(label) {
    const topic=letters(label);
    let result,score=0;
    for(const term of lexicon) {
      for(const key of term.keys) {
        if(key.length>score && topic.includes(key)) { result=term;score=key.length; }
      }
    }
    return result;
  }
  function factsFor(item,title) {
    const tokens=words(title),seen=new Set(),facts=[];
    for(const [index,why] of (item.why||[]).entries()) {
      for(const [part,raw] of why.split(sentenceEnd).entries()) {
        const line=raw.trim();
        if(!line || seen.has(line) || sourceTalk.test(line))continue;
        seen.add(line);
        let score=Math.min(line.length,60)/12 + tokens.filter(k=>line.toLowerCase().includes(k)).length*2 + (index===item.answer && !weakLine.test(why)?2:0);
        if(pointing.test(line))score-=7;
        if(weakLine.test(why))score-=3;
        if(weakLine.test(line))score-=9;
        if(part>0 && !/[은는이가](?:\s|$)/.test(line))score-=5;
        if(line.length<13)score-=5;
        if(part>0)score-=1;
        facts.push({line,score,index});
      }
    }
    const ranked=facts.sort((a,b)=>b.score-a.score);
    if(ranked.length>2 && ranked[0].index===ranked[1].index){
      const next=ranked.findIndex(f=>f.index!==ranked[0].index);
      if(next>1 && ranked[next].score>=ranked[1].score-3) ranked.splice(1,0,ranked.splice(next,1)[0]);
    }
    return ranked.map(r=>r.line);
  }
  function gramSet(label) {
    const compact=letters(label),set=new Set();
    for(let i=0;i<compact.length-1;i++)set.add(compact.slice(i,i+2));
    return set;
  }
  function similarity(a,b) {
    let shared=0;
    for(const s of a) if(b.has(s))shared++;
    return shared / Math.max(1,a.size+b.size-shared);
  }
  function lexicalQuestion(term,key,facts) {
    const alternatives=term.group.map(([label,,why])=>({label,why})).filter(x=>x.label!==term.label);
    const main={label:term.label,why:term.why};
    // Use a complete definition; add a round-specific example only when it names the term explicitly.
    const minimum=letters(term.label);
    const aliases=term.keys.filter(k=>k.length>=2);
    const example=facts.find(line=>line.length>=18 && line.length<=120 && !weakLine.test(line) && !pointing.test(line) &&
      (letters(line).includes(minimum) || aliases.some(a=>letters(line).includes(a))) && line!==term.why);
    if(example) main.why+=" "+example;
    const names = [...new Set([term.label.split("(")[0],...term.label.match(/[a-z][a-z0-9-]*/gi)||[]])].filter(n=>n.length>=2);
    let cloze="";
    for(const line of facts) {
      if(line.length<22 || line.length>125 || weakLine.test(line) || /이 수치|이보다|이 조건|네 (?:가지|수치)|단순히|역할을 하지|설명과|관련이 적|구별|어렵|다르|않는다|해당한다|맞지/.test(line))continue;
      const name=names.find(n=>line.toLowerCase().startsWith(n.toLowerCase()) && /^(?:은|는|이란|란)\s/.test(line.slice(n.length)));
      if(!name)continue;
      const description=line.slice(name.length).replace(/^(?:이란|란|은|는)\s/,"");
      const compact=letters(description);
      if(term.keys.some(k=>compact.includes(k))||names.some(n=>compact.includes(letters(n))) || description.length<15)continue;
      // A specific statement can fit several terms. The independent definition pins down the one intended.
      cloze="작업 노트의 빈칸에 들어갈 용어는 무엇인가요?\n\n[　　　　 ] — "+description+"\n"+term.why;
      break;
    }
    const instruction=/^[\d]/.test(term.label) ? "아래 설명에 맞는 치수나 길이를 고르세요." : "아래 설명에 해당하는 용어를 고르세요.";
    return {stem:cloze||instruction+"\n\n"+term.why,...shuffleChoices([main,...alternatives],key)};
  }
  const topicFamily = [/기능|효용|효과|역할|성격|특성/,/치수|크기|규격|판형/,/화재|안전|소화/,/잉크|비이클|비히클/,/띄어|띄우|띄어쓰/,/색상|색채|명도|채도/,/세리프|활자|글꼴|서체/,/유통|판매|시장/,/인쇄기|윤전기|매엽기/,/색분해|색판|분판/,/망점|망선/,/교정|수정 지시/,/책등|양장|양제/,/기획|편집 계획/,/종이 산도|수소 이온|pH/i];
  function topicQuestion(entry,candidates,seed) {
    const compatible=[];
    const selected=[entry];
    const count=candidates.length, start=seed%count;
    for(let offset=0;offset<Math.min(count,72);offset++) {
      const candidate=candidates[(start+offset)%count];
      if(!candidate.facts.length || candidate.title===entry.title || sourceTalk.test(candidate.title))continue;
      const overlap=similarity(entry.grams,candidate.grams);
      if(topicFamily.some(f=>f.test(entry.title)&&f.test(candidate.title)))continue;
      if(overlap>.18 || entry.tokens.some(t=>candidate.title.includes(t)) || candidate.tokens.some(t=>entry.title.includes(t)))continue;
      if(!candidate.tokens.length || entry.facts.slice(0,2).some(line=>candidate.tokens.some(t=>line.toLowerCase().includes(t))))continue;
      compatible.push({candidate,overlap});
    }
    compatible.sort((a,b)=>b.overlap-a.overlap);
    for(const {candidate} of compatible) {
      if(selected.some(other=>other.title===candidate.title || similarity(other.grams,candidate.grams)>.20))continue;
      selected.push(candidate);
      if(selected.length===4)break;
    }
    if(selected.length<4) {
      for(const candidate of candidates) {
        if(!candidate.facts.length||selected.some(e=>e.title===candidate.title||similarity(e.grams,candidate.grams)>.27))continue;
        selected.push(candidate);
        if(selected.length===4)break;
      }
    }
    if(selected.length<4)return null;
    const safeClues=entry.facts.filter(line=>!letters(line).includes(letters(entry.title)));
    const clues=(safeClues.length?safeClues:entry.facts.map(line=>line.replaceAll(entry.title,"[　　　　 ]"))).slice(0,2);
    const stem="다음 설명들이 공통으로 다루는 학습 주제는 무엇인가요?\n\n"+clues.join("\n");
    const cards=selected.map((c,i)=>{
      const detail=c.facts.find(line=>!clues.includes(line) && !weakLine.test(line)) || c.facts[0];
      const why=i===0 ? "‘"+c.title+"’에 해당한다. "+detail : "‘"+c.title+"’에서 살피는 내용은 다음과 같다. "+c.facts[0];
      return {label:c.title,why};
    });
    return {stem:clues.length===1?stem.replace("설명들이 공통으로","설명이"):stem,...shuffleChoices(cards,entry.key)};
  }
  const chapterDefaults={plan:"ISBN",edit:"DTP",image:"픽셀",type:"자간",digital:"HTML",layout:"그리드",print:"평판",color:"명도",materials:"평량",prepress:"CTP",offset:"블랭킷통",inks:"비히클",press:"스퀴지",finish:"정합",quality:"피킹"};
  function buildArchiveDrills(analysis,chapters,custom) {
    const overrides=custom instanceof Map?custom:new Map(Array.isArray(custom)?custom.map(item=>[item.date+"."+item.n,item]):Object.entries(custom||{}));
    const byChapter=new Map(),unique=new Map();
    const entries=analysis.map(item=>{
      const title=labelOf(item.topic),key=item.date+"."+item.n;
      const entry={item,key,title,grams:gramSet(title),tokens:words(title),facts:factsFor(item,title),term:matchTerm(title)};
      const id=item.chapter+"|"+title;
      if(!unique.has(id)&&entry.facts.length){
        unique.set(id,entry);
        if(!byChapter.has(item.chapter))byChapter.set(item.chapter,[]);
        byChapter.get(item.chapter).push(entry);
      }
      return entry;
    });
    const all=[...unique.values()],result=new Map();
    for(const entry of entries) {
      const {key,item,term,facts}=entry;
      if(overrides.has(key)){result.set(key,overrides.get(key));continue;}
      let question;
      if(term) question=lexicalQuestion(term,key,facts);
      else if(facts.length)question=topicQuestion(entry,byChapter.get(item.chapter)||all,hash(key));
      if(!question && facts.length)question=topicQuestion(entry,all,hash(key));
      if(!question){
        const fallback=lexicon.find(t=>t.label===chapterDefaults[item.chapter])||lexicon[0];
        question=lexicalQuestion(fallback,key,[]);
      }
      result.set(key,question);
    }
    return result;
  }
  window.buildArchiveDrills=buildArchiveDrills;
})();
