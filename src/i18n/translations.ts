import {
  AiInsight,
  DepartmentId,
  IssueRecord,
  KaizenProposal,
  Language,
  NewsArticle,
  NotificationItem,
  OperationalStatus,
  PageId,
  SeverityLevel,
} from '../types/platform';

export const NAV_LABELS_I18N: Record<Language, Record<PageId, string>> = {
  vi: {
    'vendor-daily': 'VENDOR DAILY',
    'control-tower': 'Control Tower',
    production: 'Production',
    eqm: 'EQM',
    quality: 'Quality',
    manpower: 'Manpower',
    material: 'Material',
    'new-model': 'New Model',
    kaizen: 'Cải tiến',
    reports: 'Reports',
    'ai-advisor': 'AI Advisor',
    workflow: 'Workflow',
    'nhip-cau': 'Nhịp Cầu',
  },
  ko: {
    'vendor-daily': 'VENDOR DAILY',
    'control-tower': '관제탑 (이슈)',
    production: '생산관리',
    eqm: '설비 (EQM)',
    quality: '품질관리',
    manpower: '인력관리',
    material: '자재관리',
    'new-model': '신모델 개발',
    kaizen: '개선관리',
    reports: '보고서',
    'ai-advisor': 'AI 어드바이저',
    workflow: '워크플로우',
    'nhip-cau': '교류의 다리',
  },
};

export const DEPT_LABELS_I18N: Record<Language, Record<DepartmentId, string>> = {
  vi: {
    Production: 'Sản xuất',
    EQM: 'Thiết bị',
    Quality: 'Chất lượng',
    Manpower: 'Nhân lực',
    Material: 'Vật tư',
    'New Model': 'Model mới',
  },
  ko: {
    Production: '생산',
    EQM: '설비',
    Quality: '품질',
    Manpower: '인력',
    Material: '자재',
    'New Model': '신모델',
  },
};

export function trStatus(status: OperationalStatus, lang: Language): string {
  if (lang === 'vi') return status;
  if (status === 'ỔN ĐỊNH') return '안정';
  if (status === 'CẢNH BÁO') return '경고';
  return '위험';
}

export function trSeverity(sev: SeverityLevel, lang: Language): string {
  if (lang === 'vi') return sev;
  if (sev === 'Cao') return '높음';
  if (sev === 'Trung bình') return '보통';
  return '낮음';
}

export function trIssueStatus(status: IssueRecord['status'], lang: Language): string {
  if (lang === 'vi') return status;
  if (status === 'Đang xử lý') return '처리 중';
  if (status === 'Quá hạn') return '기한 초과';
  if (status === 'Kế hoạch') return '계획됨';
  return '해결 완료';
}

const ARTICLE_KO: Record<
  string,
  { category: string; headline: string; summary: string; author: string; fullText: string[] }
> = {
  'art-1': {
    category: '위험',
    headline: 'KTECH, 신모델 셋업 일정 지연 위험 직면',
    summary: '신모델 마감 기한 전 설비 및 인력 점검과 라인 셋업 완료가 시급합니다.',
    author: '그룹 운영 편집부',
    fullText: [
      'KTECH Complex(하이퐁 짱주에) 공장에서 신모델 CNC ON3용 KTC-L03 라인이 CNC-KTC-014 설비의 스핀들 베어링 온도 경보로 금일 06:15부터 가동 중단되었습니다.',
      'ETMS PRO 보고서에 따르면 KTECH 설비 가동률은 86% 수준이며 6대 고장 수리 중, 16대 보전 대기 중입니다. 또한 셋업/테스트 기술 인력 28명 부족으로 12월 30일 목표 일정에 큰 압박이 가해지고 있습니다.',
      '그룹 경영진은 DREAM TECH의 레이저 정렬 장비 긴급 이관 및 7014C 베어링 6세트 항공 특송(12월 10일 도착 예정)을 승인했습니다.',
    ],
  },
  'art-2': {
    category: '긍정',
    headline: 'DREAM TECH, 안정적인 라인 운영 유지',
    summary: '생산 목표 달성, 품질 지표 안정 유지, 금주 중대 이슈 없음.',
    author: '박닌 현장 특파원',
    fullText: [
      'DREAM TECH Vietnam은 그룹 건강도 95% 및 SMT·FPCB 전 4개 라인 OEE 95%로 7개 벤더 중 선두를 유지하고 있습니다.',
      '사내 불량률은 0.41%(410 PPM)로 그룹 목표치(1.0% 이하)를 크게 하회하며, SMED 퀵체인지 도입으로 모델 전환 시간을 11분으로 단축했습니다.',
      '차주 주간 운영 회의에서 타 벤더 확산을 위한 표준 운영 모델로 추천되었습니다.',
    ],
  },
  'art-3': {
    category: '경고',
    headline: 'DAAL, 생산 인력 긴급 보충 필요',
    summary: '실투입 인력이 계획 대비 8% 부족하여 금주 내 인력 충원 방안 확정 필요.',
    author: '인력 운영 데스크',
    fullText: [
      'W49 인력 보고서에 따르면 DAAL Precision Electronics는 CNC 가공 및 마감 공정에서 직접 인력 34명이 부족해 인력 충족률이 92%로 하락했습니다.',
      '특히 2급 CNC 오퍼레이터 및 최종 외관 검사 인력 부족이 DAAL-L03 테스트 런 일정에 직접적인 영향을 미치고 있습니다.',
      '긴급 대응책으로 HOJEONG VINA 숙련 기술자 14명이 2주간 파견 지원되며 HR팀이 추가 채용을 가속화하고 있습니다.',
    ],
  },
  'art-4': {
    category: '자재',
    headline: '전원 IC PMIC-982 및 초경 엔드밀 자재 부족 경보',
    summary: 'KTECH 안전 재고가 48시간 생산분만 남아 구매팀이 긴급 통관을 진행 중입니다.',
    author: '공급망 뉴스룸',
    fullText: [
      'KTECH 자재 창고는 수입 통관 CO/CQ 서류 변경으로 IC-PMIC-982 16,000개 및 마이크로 초경 엔드밀 360개 부족을 기록했습니다.',
      'KTC-L01 라인 중단을 방지하기 위해 그룹 자재관제팀이 금일 KHV 예비 재고에서 5,000개 임시 이관을 승인했습니다.',
    ],
  },
  'art-5': {
    category: '신모델',
    headline: '신모델 프로젝트 8건 중 6건 정상 진행; CNC ON1 조립 진입',
    summary: 'KHV, DREAM TECH, HOJEONG VINA가 설비 및 JIG 준비를 계획보다 2일 앞당겨 완료했습니다.',
    author: '신모델 개발본부',
    fullText: [
      '신모델 크로니클 제018호에 따르면 4분기 신모델 포트폴리오의 75%가 일정대로 진행 중이며, 특히 KHV의 CNC ON1은 설비·JIG·MRO 준비를 100% 완료했습니다.',
      '가속이 필요한 CNC ON3(KTECH)와 BAT-FRAME V3(HOJEONG)는 일일 간트 차트로 집중 관리 중입니다.',
    ],
  },
};

export function trArticle(art: NewsArticle, lang: Language): NewsArticle {
  if (lang === 'vi') return art;
  const ko = ARTICLE_KO[art.id];
  if (ko) {
    return {
      ...art,
      headline: ko.headline,
      summary: ko.summary,
      author: ko.author,
      fullText: ko.fullText,
    };
  }
  if (art.koHeadline || art.koSummary || art.koFullText) {
    return {
      ...art,
      headline: art.koHeadline || art.headline,
      summary: art.koSummary || art.summary,
      author: art.koAuthor || art.author,
      fullText: art.koFullText && art.koFullText.length > 0 ? art.koFullText : art.fullText,
    };
  }
  return art;
}

export function trArticleCategory(cat: NewsArticle['category'], lang: Language): string {
  if (lang === 'vi') return cat;
  const map: Record<NewsArticle['category'], string> = {
    'RỦI RO': '위험',
    'TÍCH CỰC': '긍정',
    'CẢNH BÁO': '경고',
    'MODEL MỚI': '신모델',
    'THIẾT BỊ': '설비',
    'CHẤT LƯỢNG': '품질',
    'VẬT TƯ': '자재',
  };
  return map[cat] || cat;
}

const ISSUE_KO: Record<string, { title: string; description: string; rootCause: string; action: string }> = {
  'I-003': {
    title: 'CNC ON3 라인 셋업 일정 지연',
    description: 'CNC-KTC-014 스핀들 베어링 결함 및 ON3 모델 JIG 인계 지연으로 KTC-L03 라인 정지.',
    rootCause: '12/02 예방보전(PM) 기한 초과 + MRO 예비 베어링 7014C 재고 부족.',
    action: 'DREAM TECH 레이저 JIG 이관 및 12/10 전 7014C 베어링 긴급 입고.',
  },
  'I-004': {
    title: '생산 오퍼레이터 인력 부족 (-8%)',
    description: 'DAAL 주·야간 실투입 인력이 계획 대비 34명 부족(92%)하여 DAAL-L03 테스트 런 영향.',
    rootCause: '11월 급여 이후 이직 증가 + 2급 CNC 자격 보유자 부족.',
    action: '단기 인력 20명 채용 + HOJEONG VINA 숙련 기술자 14명 2주간 순환 지원.',
  },
  'I-005': {
    title: 'AOI-HST-003 설비 정기 보전 도래',
    description: 'Koh Young 3D AOI 광학 렌즈 교정 및 컨베이어 레일 분기 정기 점검 필요.',
    rootCause: '연속 가동 2,100시간 도달.',
    action: '12/09 교대 시간대 PM-1180 예방보전 실시(예상 2시간).',
  },
  'I-006': {
    title: 'KTC-L03 라인 NCR-408 불량률 1.48% 초과',
    description: '설비 정지 전 1,420개 제품에서 버(Burr) 및 공차 +0.08mm 이탈 발생.',
    rootCause: '스핀들 런아웃 0.015mm 한계 초과.',
    action: '12/05 이후 생산 로트 100% 격리 선별 및 CMM 정밀 재측정.',
  },
  'I-007': {
    title: '전원 IC PMIC-982 납품 지연 (16,000개 부족)',
    description: 'Semicon Asia 선적분 통관 지연으로 주말 KTC-L01 가동 계획 위협.',
    rootCause: '수입 CO/CQ 서류 정정.',
    action: '신속 통관 처리 및 KHV 창고 5,000개 임시 차입.',
  },
  'I-008': {
    title: '방열판 K9 아노다이징 표면 스크래치',
    description: 'NCR-409에서 ESD 트레이 적재 중 680개 경미한 외관 스크래치 확인.',
    rootCause: 'ESD 트레이 쿠션 패드 6개월 사용 후 마모.',
    action: '신규 트레이 패드 180개 전면 교체 및 4시간 주기 점검.',
  },
  'I-009': {
    title: 'BAT-FRAME V3 조립 JIG 제작 지연',
    description: '신규 JIG 가공 진척률 68%로 기준 일정 대비 3일 지연.',
    rootCause: '보조 하중 센서 입고 대기.',
    action: '사내 JIG 가공실 야간 특근 편성.',
  },
  'I-010': {
    title: 'CNC-DAL-005 자동 공구교환장치(ATC) 걸림',
    description: '공압 솔레노이드 밸브 압력 저하로 공구 교환 시간 4초 증가.',
    rootCause: 'SMC 전자밸브 씰 마모.',
    action: '12/09 부품 입고 즉시 밸브 어셈블리 교체.',
  },
  'I-011': {
    title: 'KHV-L02 QFN-48 솔더 브릿지 발생',
    description: '교대 초 120개 경미 불량 발생 후 즉시 조치 완료.',
    rootCause: '스텐실 하면 솔더 페이스트 잔류.',
    action: '자동 스텐실 클리닝 주기 상향 조정.',
  },
  'I-012': {
    title: '방열 패드 Thermal Pad 1.0mm 6,500매 부족',
    description: '안전 재고가 향후 2.5일 생산분만 확보됨.',
    rootCause: '전주 생산량 12% 긴급 증산.',
    action: 'PO 승인 완료, 12/09 Shin-Etsu 출고 예정.',
  },
  'I-013': {
    title: 'DAAL-L01 탭 공구 수명 PLC 인터록 구축',
    description: '2,200사이클 도달 시 자동 정지 PLC 연동 완료.',
    rootCause: '수동 카운트 초과 운전.',
    action: 'CAPA-114 검증 완료.',
  },
  'I-014': {
    title: 'DRM-L01 라인 표준 대비 105% 속도 최적화',
    description: 'SMED 도입으로 모델 전환 시간 22분 → 11분 단축.',
    rootCause: '퀵 클램프 지그 개선.',
    action: 'KHV 및 HSTEC으로 표준 프로세스 수평 전개.',
  },
};

export function trIssue(iss: IssueRecord, lang: Language): IssueRecord {
  if (lang === 'vi') return iss;
  const ko = ISSUE_KO[iss.id];
  if (ko) return { ...iss, ...ko };
  if (iss.koTitle || iss.koDescription || iss.koRootCause || iss.koAction) {
    return {
      ...iss,
      title: iss.koTitle || iss.title,
      description: iss.koDescription || iss.description,
      rootCause: iss.koRootCause || iss.rootCause,
      action: iss.koAction || iss.action,
    };
  }
  return iss;
}

const AI_KO: Record<
  string,
  {
    title: string;
    verifiedFacts: string[];
    predictionOrHypothesis: string;
    recommendedAction: string;
  }
> = {
  'AI-01': {
    title: 'KTECH – CNC ON3 일정 지연 위험 (설비·자재 연쇄 영향)',
    verifiedFacts: [
      'KTC-L03 라인의 CNC-KTC-014 설비가 6.5시간 정지되었으며, 12/02 예정 PM이 기한 초과됨.',
      'MRO 창고 7014C 베어링 재고 1/6개; KTECH OEE가 5일간 78%에서 64%로 하락.',
      '스핀들 런아웃으로 인해 NCR-408 불량률이 1.48%(1,480 PPM)로 상승.',
    ],
    predictionOrHypothesis:
      '예측: 12/11 전 베어링 교체 및 JIG 보완이 이루어지지 않을 경우, CNC ON3 테스트 런(12/30) 지연 확률은 78%(예상 5~7일 지연)로 분석됩니다.',
    recommendedAction:
      'B블록 예비 CNC 1대 임시 전환 배치 + 7014C 베어링 항공 특송 승인 + KHV 셋업 엔지니어 6명 파견.',
  },
  'AI-02': {
    title: 'DAAL – 생산 인력 및 숙련 기능공 부족 (-8%)',
    verifiedFacts: [
      '현재 실투입 인력 398/432명(34명 부족, 충족률 92%).',
      '2급 CNC 숙련 기능공 커버리지 84%로 그룹 안전 기준(90%) 미달.',
    ],
    predictionOrHypothesis:
      '가설: 오퍼레이터 부족이 DAAL 주간 생산량 36,300개 미달 및 DAAL-L03 라인 이관 지연의 주원인입니다.',
    recommendedAction:
      'HOJEONG VINA(여유 인력 +30명)에서 숙련 기술자 14명 14일간 교차 파견 승인 및 긴급 채용 병행.',
  },
  'AI-03': {
    title: 'HSTEC – 핵심 설비 AOI-HST-003 예방보전 도래',
    verifiedFacts: [
      'AOI-HST-003 광학 검사기가 11/05 교정 이후 연속 2,100시간 가동됨.',
      '현재 HST-L01 라인은 OEE 90%, 불량률 0.72%로 정상 가동 중.',
    ],
    predictionOrHypothesis:
      '예측: 12/12 이후로 보전을 연기할 경우 HST-L01 라인의 솔더 검사 오검/미검(Escape) 위험이 15~20% 증가할 수 있습니다.',
    recommendedAction:
      '12/09 오전 2시간 계획 정지 보전 일정 유지 및 당일 야간조 보충 생산 실행.',
  },
  'AI-04': {
    title: 'HOJEONG – HOJ-L02 아노다이징 표면 스크래치 재발 경보',
    verifiedFacts: [
      'HOJEONG 불량률이 전주 0.78%에서 1.04%(그룹 한계 1.0% 초과)로 상승.',
      'NCR-409에 680건의 외관 불량이 기록됨.',
    ],
    predictionOrHypothesis:
      '가설: 노후된 ESD 트레이 패드와 컨베이어 속도 10% 상향이 맞물려 배출부 미세 충돌 유발.',
    recommendedAction:
      '금일 중 ESD 트레이 패드 180개 전면 교체 및 CAPA-113 완료 시까지 컨베이어 속도 1.2m/s로 환원.',
  },
};

export function trAiInsight(ins: AiInsight, lang: Language): AiInsight {
  if (lang === 'vi') return ins;
  const ko = AI_KO[ins.id];
  if (!ko) return ins;
  return { ...ins, ...ko };
}

const NOTIF_KO: Record<string, string> = {
  n1: 'KTECH: KTC-L03 라인 CNC-KTC-014 설비 돌발 정지',
  n2: 'AI 어드바이저: CNC ON3 신모델 마감 지연 위험 감지',
  n3: 'DAAL: 주간 계획 대비 현장 인력 8% 부족',
  n4: 'HOJEONG: 불량률 1.04% 기준 초과 (NCR-409)',
  n5: 'HOJEONG VINA: 라인 생산 효율 +4% 초과 달성',
};

export function trNotification(n: NotificationItem, lang: Language): NotificationItem {
  if (lang === 'vi') return n;
  return {
    ...n,
    title: NOTIF_KO[n.id] || n.title,
    timestamp: n.timestamp
      .replace('phút trước', '분 전')
      .replace('giờ trước', '시간 전'),
  };
}

const KAIZEN_KO: Record<
  string,
  { title: string; problemBefore: string; solutionAfter: string; metricName: string; metricUnit?: string }
> = {
  'KZN-2612-01': {
    title: 'SMT 라인 SMED 퀵 클램프 지그 표준화로 모델 전환 시간 단축',
    problemBefore:
      'FPCB 모델 변경 시 수동 볼트 체결 및 레일 수동 정렬에 22분이 소요되어 일일 110분 손실 발생.',
    solutionAfter:
      '공압 원터치 퀵 클램프와 포카요케 위치핀, 색상별 오프라인 피더 카트 5S 표준 도입.',
    metricName: '모델 전환 시간 (Changeover)',
    metricUnit: '분',
  },
  'KZN-2612-02': {
    title: 'QFN-48 자동 스텐실 하면 세정 주기 및 스퀴지 압력 최적화',
    problemBefore:
      '15매 생산마다 스텐실 하면 솔더 잔류로 KHV-L02 교대 초 솔더 브릿지 1,050 PPM 발생.',
    solutionAfter:
      '6매마다 건식-용제-진공 복합 세정 설정 및 스퀴지 압력 4.5kgf 소프트웨어 고정 잠금 적용.',
    metricName: 'QFN-48 솔더 브릿지 불량',
    metricUnit: 'PPM',
  },
  'KZN-2612-03': {
    title: 'M2 탭 공구 수명 PLC 카운트 인터록으로 공구 파손 방지',
    problemBefore:
      '작업자 수동 카운트로 2,500사이클 초과 운전이 빈번해 탭 파손 및 Chassis X3 폐기 발생.',
    solutionAfter:
      'CNC 사이클 신호를 PLC와 직결해 2,000사이클 황색 경보 및 2,200사이클 자동 정지 인터록 구축.',
    metricName: '탭 파손 불량률',
    metricUnit: '%',
  },
  'KZN-2612-04': {
    title: '옵틱 렌즈 링 4구 동시 원터치 조립 지그 개선',
    problemBefore:
      '작업자가 단일 제품을 수작업 파지·체결하여 라인당 12명 투입, 사이클 타임 18.4초 소요.',
    solutionAfter:
      '4포켓 팔레트와 중력 가이드 슈트 설계로 손목 회전 동작 축소 및 10명 운영 전환.',
    metricName: '렌즈 조립 사이클 타임',
    metricUnit: '초/개',
  },
  'KZN-2612-05': {
    title: '리플로우 로 컨베이어 센서 연동 스마트 질소(N2) 압력 제어 밸브',
    problemBefore:
      'HST-L01 로트 대기 15~20분 구간에도 질소 유량을 100% 고정 분사하여 가스 손실 발생.',
    solutionAfter:
      '입구 광센서와 비례 제어 밸브를 연동해 대기 시 유량을 35%로 자동 감압(O2 < 800ppm 유지).',
    metricName: '질소(N2) 일일 사용량',
    metricUnit: 'm3/일',
  },
  'KZN-2612-06': {
    title: '아노다이징 배출부 2중 ESD 실리콘 패드 및 컨베이어 감속 제어',
    problemBefore:
      '경질 ESD 트레이 충돌과 1.35 m/s 고속 배출로 방열판 K9 680매 미세 스크래치 발생(1.04%).',
    solutionAfter:
      'Shore 40A ESD 실리콘 완충 패드 보강 및 배출 속도를 1.15 m/s로 하향 조정.',
    metricName: 'K9 외관 스크래치 불량률',
    metricUnit: '%',
  },
  'KZN-2612-07': {
    title: 'CNC 스핀들 베어링 보호용 양압 에어 퍼지(Air-Purge) 방진 링 시제품',
    problemBefore:
      '미세 알루미늄 칩 유입으로 7014C 베어링 온도가 71°C까지 상승해 수명 급감.',
    solutionAfter:
      '0.15 MPa 양압 에어 커튼 링과 58°C 조기 경보 PT100 온도 센서 부착 제안.',
    metricName: '스핀들 베어링 최고 온도',
    metricUnit: '°C',
  },
};

export function trKaizen(k: KaizenProposal, lang: Language): KaizenProposal {
  if (lang === 'vi') return k;
  const ko = KAIZEN_KO[k.id];
  if (ko) {
    return {
      ...k,
      title: ko.title,
      problemBefore: ko.problemBefore,
      solutionAfter: ko.solutionAfter,
      metricName: ko.metricName,
      metricUnit: ko.metricUnit || k.metricUnit,
    };
  }
  if (k.koTitle || k.koProblemBefore || k.koSolutionAfter || k.koMetricName) {
    return {
      ...k,
      title: k.koTitle || k.title,
      problemBefore: k.koProblemBefore || k.problemBefore,
      solutionAfter: k.koSolutionAfter || k.solutionAfter,
      metricName: k.koMetricName || k.metricName,
    };
  }
  return k;
}

