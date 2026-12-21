import {
  MagazineArticle,
  MagazineEvent,
  MagazineGalleryItem,
  MagazineRecognition,
  VendorId,
} from '../types/platform';
export const NHIP_CAU_IMAGES = {
  teamBuilding: '/src/assets/images/nc_team_building_1797847301777.jpg',
  inspiringWorker: '/src/assets/images/nc_inspiring_worker_1797847301568.jpg',
  treePlanting: '/src/assets/images/nc_tree_planting_1797847303595.jpg',
  safetyCulture: '/src/assets/images/nc_safety_culture_1797847303524.jpg',
  sportsFootball: '/src/assets/images/nc_sports_football_1797847304194.jpg',
  birthdayCelebration: '/src/assets/images/nc_birthday_celebration_1797847303678.jpg',
} as const;

export const VENDOR_COMMUNITY_PROFILES: Record<
  string,
  {
    tagline: string;
    intro: string;
    accentColor: string;
    accentBg: string;
    achievements: string[];
  }
> = {
  KHV: {
    tagline: 'Chính xác từng chi tiết – Gắn kết từng con người',
    intro:
      'Nhà máy KHV Plant 01 tại Quế Võ (Bắc Ninh) nổi bật với văn hóa cải tiến liên tục, tinh thần kỷ luật Nhật–Hàn và các câu lạc bộ thể thao sôi nổi sau giờ làm.',
    accentColor: '#1E3A8A',
    accentBg: '#EFF6FF',
    achievements: [
      'Đạt 180 ngày liên tiếp không tai nạn lao động (Zero LTI)',
      'Giải Nhất Phong trào 5S & An toàn Quý IV/2026',
      '100% dây chuyền chủ lực đạt chuẩn ESD & ISO 9001',
    ],
  },
  DAAL: {
    tagline: 'Tiên phong chất lượng – Chia sẻ cơ hội phát triển',
    intro:
      'DAAL Precision Electronics (Yên Phong) chú trọng đào tạo tay nghề nội bộ, đồng hành cùng công nhân viên mới hòa nhập nhanh và xây dựng môi trường làm việc nhân văn.',
    accentColor: '#C2410C',
    accentBg: '#FFF7ED',
    achievements: [
      'Hoàn thành chương trình kèm cặp 45 kỹ thuật viên trẻ',
      'CLB Chạy bộ DAAL đóng góp 120 triệu quỹ học bổng',
      'Tỷ lệ hài lòng nội bộ đạt 91% trong khảo sát Q4',
    ],
  },
  'DREAM TECH': {
    tagline: 'Dẫn đầu hiệu suất – Lan tỏa tinh thần đồng đội',
    intro:
      'Dream Tech Hub (VSIP Bắc Ninh) là tập thể giàu năng lượng, dẫn đầu chỉ số vận hành toàn khối và tích cực khởi xướng các hoạt động văn hóa, thiện nguyện chung 7 Vendor.',
    accentColor: '#0F766E',
    accentBg: '#F0FDFA',
    achievements: [
      'Tập thể xuất sắc Tháng 12/2026 — OEE dẫn đầu 7 Vendor',
      'Á quân Giải bóng đá Outsourcing Group 2026',
      'Lan tỏa mô hình SMED 11 phút cho 3 nhà máy bạn',
    ],
  },
  KTECH: {
    tagline: 'Bền bỉ vượt khó – Đồng lòng bứt phá',
    intro:
      'KTECH Complex (Tràng Duệ, Hải Phòng) là nơi hội tụ những kỹ sư CNC tận tâm. Dù đối mặt nhiều thử thách chuyển giao model mới, tập thể KTECH luôn giữ vững tinh thần đoàn kết.',
    accentColor: '#B91C1C',
    accentBg: '#FEF2F2',
    achievements: [
      '3 sáng kiến cải tiến đồ gá đạt giải Khuyến khích tập đoàn',
      'Đội tình nguyện KTECH trao 80 suất quà mùa đông Hải Phòng',
      'Tổ bảo trì đêm phản ứng nhanh giảm 35% thời gian chờ',
    ],
  },
  HSTEC: {
    tagline: 'Tự động hóa sáng tạo – Môi trường xanh sạch',
    intro:
      'HSTEC Automation Vina (Quang Châu, Bắc Giang) kết hợp công nghệ tự động hóa hiện đại với các chương trình bảo vệ môi trường và chăm lo đời sống tinh thần người lao động.',
    accentColor: '#15803D',
    accentBg: '#F0FDF4',
    achievements: [
      'Vận hành dự án trồng 500 cây xanh quanh khuôn viên Zone 2',
      'Giảm 14% điện năng tiêu thụ khu vực chiếu sáng & khí nén',
      'Tổ chức ngày hội gia đình thu hút hơn 320 người tham gia',
    ],
  },
  HOJEONG: {
    tagline: 'Kỷ luật an toàn – Kết nối vững bền',
    intro:
      'Hojeong Plant A (Đại Đồng, Bắc Ninh) duy trì nếp sống văn hóa an toàn nghiêm ngặt, đồng thời thường xuyên tổ chức tiệc sinh nhật tập thể và đối thoại cởi mở giữa quản lý với công nhân.',
    accentColor: '#1D4ED8',
    accentBg: '#EFF6FF',
    achievements: [
      'Hoàn thành diễn tập PCCC & cứu nạn cứu hộ đạt loại Giỏi',
      'Duy trì 12 tháng liên tiếp tổ chức Sinh nhật kết nối theo quý',
      'Đội văn nghệ đạt giải Sáng tạo tại Gala Outsourcing',
    ],
  },
  'HOJEONG VINA': {
    tagline: 'Tương trợ anh em – Cùng nhau vươn xa',
    intro:
      'HJVN Campus (Phổ Yên, Thái Nguyên) nổi tiếng với tinh thần tương thân tương ái, sẵn sàng cử đội ngũ kỹ thuật viên lành nghề hỗ trợ các nhà máy anh em khi vào mùa cao điểm.',
    accentColor: '#0369A1',
    accentBg: '#F0F9FF',
    achievements: [
      'Cử 14 kỹ thuật viên hỗ trợ xuất sắc cho DAAL trong tháng 12',
      'Huy chương Vàng kéo co tại Ngày hội Team Building 2026',
      'Chủ trì quỹ Hiến máu nhân đạo với 165 đơn vị máu',
    ],
  },
};

export const INITIAL_MAGAZINE_ARTICLES: MagazineArticle[] = [
  {
    id: 'mag-feat-1',
    title: 'Chung một mái nhà – Kết nối 7 Vendor',
    summary:
      'Hơn 1.200 thành viên từ KHV, DAAL, DREAM TECH, KTECH, HSTEC, HOJEONG và HOJEONG VINA cùng hội tụ trong ngày hội gắn kết lớn nhất năm 2026.',
    content: [
      'Sáng ngày 06/12/2026, khuôn viên trung tâm SEV Center rộn ràng tiếng cười và sắc áo đồng phục của 7 đại gia đình Vendor trong chương trình Ngày hội Kết nối Outsourcing Group – "One Team, One Family".',
      'Từ các trận thi đấu kéo co đầy kịch tính, đường chạy tiếp sức liên nhà máy cho đến góc triển lãm hình ảnh văn hóa an toàn 5S, mọi khoảng cách địa lý giữa Bắc Ninh, Hải Phòng, Bắc Giang và Thái Nguyên dường như được xóa nhòa.',
      'Ban điều hành chia sẻ: "Công nghệ, máy móc và chỉ số OEE tạo nên năng lực sản xuất hôm nay, nhưng chính sự tin tưởng và tinh thần sẻ chia giữa con người ở 7 nhà máy mới là cầu nối đưa cả tập đoàn đi xa hơn trong năm 2027."',
      'Khép lại chương trình là khoảnh khắc hơn 1.200 bàn tay cùng giơ cao khẩu hiệu "Kết nối hôm nay – Vững mạnh ngày mai", đánh dấu khởi đầu cho chuỗi hoạt động thể thao, thiện nguyện và học hỏi liên Vendor năm mới.',
    ],
    category: 'hoat-dong-ket-noi',
    vendorId: 'ALL',
    authorId: 'u-admin',
    authorName: 'Ban Biên Tập Nhịp Cầu',
    authorRole: 'Group Admin',
    coverImage: NHIP_CAU_IMAGES.teamBuilding,
    galleryImages: [
      NHIP_CAU_IMAGES.teamBuilding,
      NHIP_CAU_IMAGES.sportsFootball,
      NHIP_CAU_IMAGES.treePlanting,
      NHIP_CAU_IMAGES.birthdayCelebration,
    ],
    publishedDate: '08/12/2026',
    status: 'PUBLISHED',
    featured: true,
    readTimeMin: 4,
    likes: ['u-admin', 'u-khv', 'u-dream', 'u-eqm', 'u-qa'],
    comments: [
      {
        id: 'mc-1',
        authorId: 'u-dream',
        authorName: 'Choi Min-Seok (CM)',
        authorRole: 'Vendor Manager (DREAM TECH)',
        vendorScope: 'DREAM TECH',
        text: 'Một ngày thật tuyệt vời! Hẹn gặp lại anh em 7 Vendor tại giải bóng đá tháng 12 này.',
        timestamp: '08/12/2026 09:15',
      },
      {
        id: 'mc-2',
        authorId: 'u-hjvn',
        authorName: 'Đặng Hoàng Sơn (DS)',
        authorRole: 'Vendor Manager (HOJEONG VINA)',
        vendorScope: 'HOJEONG VINA',
        text: 'Đội kéo co Phổ Yên rất tự hào khi được giao lưu với mọi người!',
        timestamp: '08/12/2026 10:40',
      },
    ],
    tags: ['Team Building', '7 Vendor', 'One Team'],
    isDemo: true,
  },
  {
    id: 'mag-feat-2',
    title: 'Đổi mới sáng tạo từ chính người đứng chuyền',
    summary:
      'Hơn 28 sáng kiến Kaizen thực tế được chia sẻ trực tiếp giữa các xưởng SMT, CNC và lắp ráp trong buổi tọa đàm kỹ thuật cuối năm.',
    content: [
      'Không cần những phòng thí nghiệm lớn, nhiều cải tiến mang lại hiệu quả vượt trội trong năm 2026 lại bắt đầu từ những quan sát tỉ mỉ hàng ngày của công nhân và trưởng chuyền.',
      'Tại diễn đàn Chia sẻ & Học hỏi, các nhóm cải tiến từ DREAM TECH, KHV và KTECH đã mang trực tiếp mô hình đồ gá, hộp feeder và bảng kiểm tra nhanh 5S đến trình diễn để các nhà máy bạn học hỏi và nhân rộng.',
      'Điểm đáng quý nhất là tinh thần mở lòng: mọi bí quyết tiết kiệm thời gian chuyển đổi model hay giảm mỏi tay cho công nhân đều được chia sẻ trọn vẹn vì mục tiêu phát triển chung.',
    ],
    category: 'chia-se-hoc-hoi',
    vendorId: 'DREAM TECH',
    authorId: 'u-dream',
    authorName: 'Choi Min-Seok (CM)',
    authorRole: 'Vendor Manager (DREAM TECH)',
    coverImage: NHIP_CAU_IMAGES.inspiringWorker,
    galleryImages: [NHIP_CAU_IMAGES.inspiringWorker, NHIP_CAU_IMAGES.safetyCulture],
    publishedDate: '07/12/2026',
    status: 'PUBLISHED',
    featured: true,
    readTimeMin: 3,
    likes: ['u-admin', 'u-eqm', 'u-ktech'],
    comments: [],
    tags: ['Kaizen', 'Học hỏi', 'Sáng tạo'],
    isDemo: true,
  },
  {
    id: 'mag-feat-3',
    title: 'Tự hào chuẩn mực chất lượng & an toàn tại 7 nhà máy',
    summary:
      'Hành trình xây dựng không gian làm việc sạch đẹp, tuân thủ nghiêm ngặt quy trình an toàn ESD và PCCC của đội ngũ quản lý chất lượng.',
    content: [
      'Mỗi buổi sáng trước khi bấm nút khởi động dây chuyền, nghi thức kiểm tra an toàn 5 phút đã trở thành thói quen tự giác trên toàn bộ 7 nhà máy thuộc Outsourcing Group.',
      'Nhờ sự đồng hành sát sao giữa Ban An toàn và từng tổ trưởng chuyền, chỉ số sự cố lao động năm 2026 giảm rõ rệt, tạo nên sự an tâm tuyệt đối cho người lao động và gia đình.',
    ],
    category: 'van-hoa-an-toan',
    vendorId: 'KHV',
    authorId: 'u-qa',
    authorName: 'Nguyễn Thu Hà (NH)',
    authorRole: 'Quality Assurance Lead',
    coverImage: NHIP_CAU_IMAGES.safetyCulture,
    publishedDate: '06/12/2026',
    status: 'PUBLISHED',
    featured: true,
    readTimeMin: 3,
    likes: ['u-admin', 'u-khv', 'u-hojeong'],
    comments: [],
    tags: ['An toàn', 'ESD', 'Văn hóa'],
    isDemo: true,
  },
  {
    id: 'mag-1',
    title: 'Người truyền cảm hứng từ KTECH',
    summary:
      'Vượt khó, sáng tạo và luôn hướng tới mục tiêu chung trong những ca làm việc cao điểm tại xưởng CNC Tràng Duệ.',
    content: [
      'Gắn bó với KTECH từ những ngày đầu đặt máy CNC đầu tiên, chị Hoàng Thị Lan Anh được đồng nghiệp gọi thân mật là "người giữ nhịp" của ca sản xuất đêm.',
      'Không chỉ luôn hoàn thành tốt nhiệm vụ kiểm tra thông số kỹ thuật và hướng dẫn công nhân mới, chị còn chủ động đề xuất bảng màu phân biệt nhanh dao cắt mòn giúp giảm sai lỗi và tiết kiệm thời gian giao ca.',
      '"Mỗi khi nhìn cả chuyền đồng lòng vượt qua đơn hàng gấp mà mọi người vẫn cười vui, tôi thấy mọi cố gắng đều xứng đáng," chị chia sẻ.',
    ],
    category: 'guong-mat',
    vendorId: 'KTECH',
    authorId: 'u-ktech',
    authorName: 'Lê Minh Khang (LK)',
    authorRole: 'Vendor Manager (KTECH)',
    coverImage: NHIP_CAU_IMAGES.inspiringWorker,
    publishedDate: '08/12/2026',
    status: 'PUBLISHED',
    readTimeMin: 4,
    likes: ['u-admin', 'u-ktech', 'u-qa', 'u-daal'],
    comments: [
      {
        id: 'mc-3',
        authorId: 'u-admin',
        authorName: 'Trần Nguyên (TN)',
        authorRole: 'Central Group Admin',
        vendorScope: 'ALL',
        text: 'Tấm gương tuyệt vời về tinh thần trách nhiệm và sự tận tâm!',
        timestamp: '08/12/2026 11:05',
      },
    ],
    tags: ['Gương mặt tiêu biểu', 'KTECH'],
    isDemo: true,
  },
  {
    id: 'mag-2',
    title: 'Trồng cây xanh – Vì một tương lai xanh',
    summary:
      'Hoạt động ý nghĩa của tập thể 7 Vendor phủ xanh khuôn viên nhà máy và lan tỏa lối sống bền vững tại địa phương.',
    content: [
      'Hơn 200 tình nguyện viên từ 7 nhà máy đã cùng nhau trồng mới 500 cây xanh tại khuôn viên HSTEC Bắc Giang và tuyến đường dẫn vào khu công nghiệp.',
      'Chương trình còn kết hợp thu gom pin cũ, đổi chai nhựa lấy cây sen đá để bàn làm việc, khuyến khích mỗi thành viên bắt đầu thói quen sống xanh từ những việc nhỏ nhất.',
    ],
    category: 'vi-cong-dong',
    vendorId: 'HSTEC',
    authorId: 'u-hstec',
    authorName: 'Kim Tae-Hyun (KT)',
    authorRole: 'Vendor Manager (HSTEC)',
    coverImage: NHIP_CAU_IMAGES.treePlanting,
    publishedDate: '05/12/2026',
    status: 'PUBLISHED',
    readTimeMin: 3,
    likes: ['u-admin', 'u-hstec', 'u-dream'],
    comments: [],
    tags: ['Thiện nguyện', 'Môi trường xanh'],
    isDemo: true,
  },
  {
    id: 'mag-3',
    title: 'An toàn là trên hết – Trước mỗi ca máy',
    summary:
      'Cùng xây dựng môi trường làm việc an toàn, chuẩn mực từ khâu bảo hộ cá nhân đến kiểm tra thiết bị trước giờ vận hành.',
    content: [
      'Văn hóa an toàn không chỉ nằm trên bảng nội quy mà được thể hiện qua từng hành động nhắc nhở nhẹ nhàng nhưng kiên quyết giữa các thành viên trên chuyền.',
      'Tháng 12 này, cả 7 nhà máy đồng loạt triển khai chiến dịch "An toàn 3 không" — Không bỏ sót PPE, Không vận hành máy khi chưa kiểm tra bảo vệ, và Không ngại lên tiếng khi thấy nguy cơ.',
    ],
    category: 'van-hoa-an-toan',
    vendorId: 'HOJEONG',
    authorId: 'u-hojeong',
    authorName: 'Lee Jung-Woo (LJ)',
    authorRole: 'Vendor Manager (HOJEONG)',
    coverImage: NHIP_CAU_IMAGES.safetyCulture,
    publishedDate: '04/12/2026',
    status: 'PUBLISHED',
    readTimeMin: 3,
    likes: ['u-admin', 'u-hojeong', 'u-eqm'],
    comments: [],
    tags: ['An toàn lao động', '5S'],
    isDemo: true,
  },
  {
    id: 'mag-4',
    title: 'Khoảnh khắc đẹp tại Ngày hội Thể thao 7 Vendor',
    summary:
      'Tinh thần đồng đội, những nụ cười rạng rỡ và khoảnh khắc cháy hết mình của các vận động viên không chuyên trên sân cỏ.',
    content: [
      'Giải giao hữu bóng đá và kéo co liên Vendor năm nay quy tụ 14 đội thi từ khắp các xưởng sản xuất. Dù lịch sản xuất cuối năm bận rộn, ai nấy đều ra sân với năng lượng rực lửa và tinh thần fair-play đáng nể.',
      'Những cái bắt tay sau trận đấu và tiếng cổ vũ không ngớt trên khán đài là minh chứng đẹp nhất cho tình gắn kết của đại gia đình Outsourcing Group.',
    ],
    category: 'khoanh-khac-dep',
    vendorId: 'HOJEONG VINA',
    authorId: 'u-hjvn',
    authorName: 'Đặng Hoàng Sơn (DS)',
    authorRole: 'Vendor Manager (HOJEONG VINA)',
    coverImage: NHIP_CAU_IMAGES.sportsFootball,
    publishedDate: '03/12/2026',
    status: 'PUBLISHED',
    readTimeMin: 2,
    likes: ['u-admin', 'u-hjvn', 'u-khv', 'u-daal', 'u-dream'],
    comments: [],
    tags: ['Thể thao', 'Khoảnh khắc'],
    isDemo: true,
  },
  {
    id: 'mag-5',
    title: 'Chúc mừng sinh nhật các thành viên Tháng 12',
    summary:
      'Gửi những lời chúc ấm áp, sức khỏe và thành công tới hơn 140 anh chị em có ngày sinh nhật trong tháng cuối năm 2026.',
    content: [
      'Như một nét đẹp quen thuộc mỗi tháng, Công đoàn các nhà máy phối hợp cùng Ban Nhân sự tổ chức bữa tiệc sinh nhật ấm cúng với bánh kem, thiệp tay và những phần quà nhỏ đầy trân trọng.',
      'Chúc toàn thể anh chị em sinh nhật Tháng 12 luôn dồi dào sức khỏe, ngập tràn niềm vui bên gia đình và gặt hái thật nhiều dấu ấn đáng nhớ cùng đại gia đình Outsourcing Group!',
    ],
    category: 'sinh-nhat',
    vendorId: 'DAAL',
    authorId: 'u-daal',
    authorName: 'Nguyễn Văn Hùng (NH)',
    authorRole: 'Vendor Manager (DAAL)',
    coverImage: NHIP_CAU_IMAGES.birthdayCelebration,
    publishedDate: '02/12/2026',
    status: 'PUBLISHED',
    readTimeMin: 2,
    likes: ['u-daal', 'u-admin', 'u-hojeong'],
    comments: [],
    tags: ['Sinh nhật', 'Chúc mừng'],
    isDemo: true,
  },
  {
    id: 'mag-6',
    title: '5 bí quyết làm việc nhóm hiệu quả trên dây chuyền',
    summary:
      'Từ kinh nghiệm thực tế của các trưởng chuyền xuất sắc: giao tiếp rõ ràng, hỗ trợ chéo ca và ghi nhận kịp thời.',
    content: [
      '1. Họp đầu ca đúng 5 phút, nói rõ mục tiêu và điểm cần lưu ý thay vì kéo dài.',
      '2. Đào tạo chéo ít nhất 2 vị trí cho mỗi thành viên để linh hoạt hỗ trợ khi có người nghỉ phép.',
      '3. Báo cáo ngay khi thấy bất thường nhỏ thay vì chờ đến khi thành lỗi lớn.',
      '4. Tôn trọng thời gian giao ca và bàn giao sạch sẽ cho ca tiếp theo.',
      '5. Luôn dành lời cảm ơn chân thành sau mỗi ca làm việc vượt mục tiêu.',
    ],
    category: 'chia-se-hoc-hoi',
    vendorId: 'ALL',
    authorId: 'u-plan',
    authorName: 'Vũ Đức Anh (VA)',
    authorRole: 'Production Planner',
    coverImage: NHIP_CAU_IMAGES.safetyCulture,
    publishedDate: '01/12/2026',
    status: 'PUBLISHED',
    readTimeMin: 4,
    likes: ['u-admin', 'u-khv', 'u-daal', 'u-dream', 'u-ktech', 'u-hstec'],
    comments: [
      {
        id: 'mc-4',
        authorId: 'u-clerk-khv',
        authorName: 'Nguyễn Văn Tài (VT)',
        authorRole: 'Line/QA Clerk (KHV)',
        vendorScope: 'KHV',
        text: 'Rất thiết thực cho các tổ mới thành lập, mình đã chia sẻ lại cho nhóm line KHV-L01.',
        timestamp: '02/12/2026 07:45',
      },
    ],
    tags: ['Kỹ năng', 'Làm việc nhóm'],
    isDemo: true,
  },
  {
    id: 'mag-7',
    title: 'KHV: Tổng kết hoạt động gắn kết Quý IV/2026',
    summary:
      'Cùng nhìn lại những thành tựu nổi bật, phong trào 5S và các buổi giao lưu văn hóa đáng nhớ của đại gia đình KHV Quế Võ.',
    content: [
      'Trong Quý IV/2026, KHV không chỉ duy trì điểm sức khỏe vận hành ở nhóm dẫn đầu mà còn tổ chức thành công 3 giải thể thao nội bộ và 1 chương trình trao quà cho học sinh khó khăn tại Quế Võ.',
      'Tập thể nhà máy đặt mục tiêu bước sang năm 2027 tiếp tục giữ vững Zero Accident và mở rộng câu lạc bộ học tiếng Hàn – Việt giao lưu hàng tuần.',
    ],
    category: 'hoat-dong-ket-noi',
    vendorId: 'KHV',
    authorId: 'u-khv',
    authorName: 'Park Joon-Ho (PJ)',
    authorRole: 'Vendor Manager (KHV)',
    coverImage: NHIP_CAU_IMAGES.teamBuilding,
    publishedDate: '08/12/2026',
    status: 'PUBLISHED',
    readTimeMin: 3,
    likes: ['u-khv', 'u-admin'],
    comments: [],
    tags: ['KHV', 'Tổng kết Q4'],
    isDemo: true,
  },
  // Pending / Workflow demonstration articles
  {
    id: 'mag-wf-1',
    title: 'Đề xuất album: Hậu trường chuẩn bị Year End Party 2026',
    summary:
      'Những hình ảnh tập luyện văn nghệ và trang trí sân khấu sôi động của đội ngũ tình nguyện HOJEONG chờ Ban Biên Tập duyệt đăng.',
    content: [
      'Chỉ còn chưa đầy 2 tuần nữa là đến đêm gala tổng kết năm. Đội văn nghệ HOJEONG đã tranh thủ sau giờ làm để tập luyện 3 tiết mục hát múa giao lưu Việt–Hàn.',
      'Bài viết gửi kèm đề xuất mở mục bình chọn tiết mục yêu thích nhất ngay trên chuyên trang Nhịp Cầu.',
    ],
    category: 'khoanh-khac-dep',
    vendorId: 'HOJEONG',
    authorId: 'u-clerk-hojeong',
    authorName: 'Bùi Ngọc Lan (NL)',
    authorRole: 'Line/QA Clerk (HOJEONG)',
    coverImage: NHIP_CAU_IMAGES.birthdayCelebration,
    publishedDate: '08/12/2026',
    status: 'SUBMITTED',
    readTimeMin: 2,
    likes: [],
    comments: [],
    tags: ['YEP 2026', 'Hậu trường'],
    isDemo: true,
  },
  {
    id: 'mag-wf-2',
    title: 'Chương trình Hiến máu nhân đạo – Giọt hồng Phổ Yên',
    summary:
      'Cập nhật kết quả đợt hiến máu đợt 2 với 165 đơn vị máu tiếp nhận từ cán bộ công nhân viên HOJEONG VINA và các nhà máy bạn.',
    content: [
      'Hoạt động hiến máu thường niên tại campus Phổ Yên đã nhận được sự hưởng ứng nhiệt tình từ đông đảo anh chị em công nhân.',
      'Đang chờ Ban Biên Tập rà soát số liệu cuối cùng trước khi phát hành chính thức.',
    ],
    category: 'vi-cong-dong',
    vendorId: 'HOJEONG VINA',
    authorId: 'u-hjvn',
    authorName: 'Đặng Hoàng Sơn (DS)',
    authorRole: 'Vendor Manager (HOJEONG VINA)',
    coverImage: NHIP_CAU_IMAGES.treePlanting,
    publishedDate: '09/12/2026',
    status: 'REVIEWING',
    readTimeMin: 3,
    likes: [],
    comments: [],
    reviewNote: 'Đang kiểm tra bổ sung ảnh trao giấy chứng nhận.',
    tags: ['Hiến máu', 'Cộng đồng'],
    isDemo: true,
  },
  {
    id: 'mag-wf-3',
    title: 'Kinh nghiệm bảo dưỡng phòng ngừa giúp giảm dừng máy mùa cao điểm',
    summary:
      'Bài viết tổng hợp từ đội EQM sẵn sàng lên sóng số đặc biệt đầu tháng 1/2027.',
    content: [
      'Bộ checklist 4 bước kiểm tra nhanh đầu ca đã giúp các chuyền CNC giảm rõ rệt sự cố vòng bi và cảm biến an toàn.',
    ],
    category: 'chia-se-hoc-hoi',
    vendorId: 'KTECH',
    authorId: 'u-eqm',
    authorName: 'Phạm Hoàng Nam (PN)',
    authorRole: 'EQM Department Lead',
    coverImage: NHIP_CAU_IMAGES.inspiringWorker,
    publishedDate: '12/12/2026',
    scheduledDate: '2026-12-15',
    status: 'APPROVED',
    readTimeMin: 4,
    likes: [],
    comments: [],
    reviewedBy: 'Trần Nguyên (TN)',
    reviewedAt: '08/12/2026 14:20',
    tags: ['EQM', 'PM', 'Kinh nghiệm'],
    isDemo: true,
  },
];

export const INITIAL_MAGAZINE_EVENTS: MagazineEvent[] = [
  {
    id: 'evt-sports-2026',
    title: 'Giải Thể thao Outsourcing 2026',
    category: 'Thể thao',
    organizer: 'Ban Văn hóa & Công đoàn 7 Vendor',
    participatingVendors: 'ALL',
    date: '2026-12-20',
    timeRange: '07:30 – 16:30',
    location: 'SEV Center',
    description:
      'Giải đấu thường niên gồm bóng đá nam/nữ 7 người, kéo co đồng đội, chạy tiếp sức và cầu lông giao lưu giữa cả 7 nhà máy. Có giải thưởng hấp dẫn và khu vực cổ động gia đình.',
    coverImage: NHIP_CAU_IMAGES.sportsFootball,
    registrationDeadline: '2026-12-18',
    participantLimit: 250,
    registeredUserIds: ['u-admin', 'u-khv', 'u-dream', 'u-hjvn'],
    registeredNames: ['Trần Nguyên (TN)', 'Park Joon-Ho (PJ)', 'Choi Min-Seok (CM)', 'Đặng Hoàng Sơn (DS)'],
    status: 'Open',
    isDemo: true,
  },
  {
    id: 'evt-charity-2026',
    title: 'Chương trình Thiện nguyện Vì Cộng đồng',
    category: 'Thiện nguyện',
    organizer: 'CLB Tình nguyện Outsourcing Group',
    participatingVendors: 'ALL',
    date: '2026-12-25',
    timeRange: '08:00 – 12:00',
    location: 'Nhà trẻ Hoa Mai',
    description:
      'Hành trình trao tặng áo ấm, sách vở, dụng cụ học tập và tổ chức Giáng sinh ấm áp cho các em nhỏ có hoàn cảnh khó khăn tại Nhà trẻ Hoa Mai.',
    coverImage: NHIP_CAU_IMAGES.treePlanting,
    registrationDeadline: '2026-12-22',
    participantLimit: 80,
    registeredUserIds: ['u-qa', 'u-hstec'],
    registeredNames: ['Nguyễn Thu Hà (NH)', 'Kim Tae-Hyun (KT)'],
    status: 'Closing Soon',
    isDemo: true,
  },
  {
    id: 'evt-yep-2026',
    title: 'Year End Party 2026',
    category: 'Lễ hội & Gala',
    organizer: 'Ban Điều hành Tập đoàn',
    participatingVendors: 'ALL',
    date: '2026-12-31',
    timeRange: '17:30 – 21:30',
    location: 'SEV Center',
    description:
      'Đêm hội tổng kết năm 2026 – Vinh danh các cá nhân & tập thể xuất sắc của 7 Vendor, biểu diễn văn nghệ giao lưu Việt–Hàn và bốc thăm may mắn đầu năm mới.',
    coverImage: NHIP_CAU_IMAGES.birthdayCelebration,
    registrationDeadline: '2026-12-26',
    participantLimit: 600,
    registeredUserIds: ['u-admin', 'u-plan', 'u-eqm', 'u-daal', 'u-hojeong'],
    registeredNames: [
      'Trần Nguyên (TN)',
      'Vũ Đức Anh (VA)',
      'Phạm Hoàng Nam (PN)',
      'Nguyễn Văn Hùng (NH)',
      'Lee Jung-Woo (LJ)',
    ],
    status: 'Open',
    isDemo: true,
  },
  {
    id: 'evt-bday-dec',
    title: 'Sinh nhật Tập thể Tháng 12 – Kết nối ấm áp',
    category: 'Sinh nhật',
    organizer: 'Phòng Nhân sự & Công đoàn DAAL / KHV',
    participatingVendors: ['KHV', 'DAAL', 'HOJEONG'],
    date: '2026-12-22',
    timeRange: '11:30 – 12:30',
    location: 'Nhà ăn Trung tâm Tầng 2',
    description:
      'Buổi tiệc chúc mừng sinh nhật chung cho anh chị em có ngày sinh trong tháng 12, giao lưu mini game và tặng thiệp chúc mừng.',
    coverImage: NHIP_CAU_IMAGES.birthdayCelebration,
    registrationDeadline: '2026-12-21',
    participantLimit: 120,
    registeredUserIds: ['u-daal'],
    registeredNames: ['Nguyễn Văn Hùng (NH)'],
    status: 'Open',
    isDemo: true,
  },
  {
    id: 'evt-teambuilding-q1',
    title: 'Team Building Đầu Xuân 2027 – Vươn xa cùng nhau',
    category: 'Team Building',
    organizer: 'Ban Truyền thông Nội bộ',
    participatingVendors: 'ALL',
    date: '2027-01-16',
    timeRange: '07:00 – 18:00',
    location: 'Khu sinh thái Ecopark',
    description:
      'Chương trình dã ngoại gắn kết đầu năm với các thử thách đồng đội ngoài trời, giao lưu quản lý 7 nhà máy và định hướng tinh thần năm mới.',
    coverImage: NHIP_CAU_IMAGES.teamBuilding,
    registrationDeadline: '2027-01-10',
    participantLimit: 300,
    registeredUserIds: ['u-admin'],
    registeredNames: ['Trần Nguyên (TN)'],
    status: 'Open',
    isDemo: true,
  },
];

export const INITIAL_MAGAZINE_GALLERY: MagazineGalleryItem[] = [
  {
    id: 'gal-1',
    albumName: 'Team Building 7 Vendor 2026',
    eventId: 'evt-sports-2026',
    vendorId: 'ALL',
    imageUrl: NHIP_CAU_IMAGES.teamBuilding,
    caption: 'Toàn thể các đội hình 7 Vendor cùng hò reo khai mạc ngày hội kết nối.',
    uploadedBy: 'Ban Biên Tập Nhịp Cầu',
    uploadDate: '08/12/2026',
    isDemo: true,
  },
  {
    id: 'gal-2',
    albumName: 'Sinh nhật & Gắn kết',
    eventId: 'evt-bday-dec',
    vendorId: 'DAAL',
    imageUrl: NHIP_CAU_IMAGES.birthdayCelebration,
    caption: 'Khoảnh khắc ấm áp mừng sinh nhật các thành viên Tháng 12.',
    uploadedBy: 'Nguyễn Văn Hùng (NH)',
    uploadDate: '07/12/2026',
    isDemo: true,
  },
  {
    id: 'gal-3',
    albumName: 'Giải Thể thao 7 Vendor',
    eventId: 'evt-sports-2026',
    vendorId: 'HOJEONG VINA',
    imageUrl: NHIP_CAU_IMAGES.sportsFootball,
    caption: 'Trận đấu bóng đá giao hữu sôi động giữa các đội bóng liên nhà máy.',
    uploadedBy: 'Đặng Hoàng Sơn (DS)',
    uploadDate: '06/12/2026',
    isDemo: true,
  },
  {
    id: 'gal-4',
    albumName: 'Vì Cộng đồng & Môi trường',
    eventId: 'evt-charity-2026',
    vendorId: 'HSTEC',
    imageUrl: NHIP_CAU_IMAGES.treePlanting,
    caption: 'Đội tình nguyện cùng chung tay trồng cây xanh phủ mát khuôn viên.',
    uploadedBy: 'Kim Tae-Hyun (KT)',
    uploadDate: '05/12/2026',
    isDemo: true,
  },
  {
    id: 'gal-5',
    albumName: 'Văn hóa An toàn & 5S',
    vendorId: 'KHV',
    imageUrl: NHIP_CAU_IMAGES.safetyCulture,
    caption: 'Hai kỹ sư Việt – Hàn rà soát checklist an toàn đầu ca với nụ cười thân thiện.',
    uploadedBy: 'Park Joon-Ho (PJ)',
    uploadDate: '04/12/2026',
    isDemo: true,
  },
  {
    id: 'gal-6',
    albumName: 'Gương mặt Outsourcing',
    vendorId: 'KTECH',
    imageUrl: NHIP_CAU_IMAGES.inspiringWorker,
    caption: 'Chị Hoàng Thị Lan Anh – gương mặt truyền cảm hứng tại KTECH.',
    uploadedBy: 'Lê Minh Khang (LK)',
    uploadDate: '03/12/2026',
    isDemo: true,
  },
  {
    id: 'gal-7',
    albumName: 'Team Building 7 Vendor 2026',
    eventId: 'evt-yep-2026',
    vendorId: 'DREAM TECH',
    imageUrl: NHIP_CAU_IMAGES.teamBuilding,
    caption: 'Sắc áo đồng phục 7 Vendor rực rỡ giữa sân cỏ ngày hội cuối năm.',
    uploadedBy: 'Choi Min-Seok (CM)',
    uploadDate: '02/12/2026',
    isDemo: true,
  },
  {
    id: 'gal-8',
    albumName: 'Sinh nhật & Gắn kết',
    eventId: 'evt-bday-dec',
    vendorId: 'HOJEONG',
    imageUrl: NHIP_CAU_IMAGES.birthdayCelebration,
    caption: 'Niềm vui sẻ chia sau giờ làm tại buổi tiệc gắn kết tập thể HOJEONG.',
    uploadedBy: 'Lee Jung-Woo (LJ)',
    uploadDate: '01/12/2026',
    isDemo: true,
  },
];

export const INITIAL_MAGAZINE_RECOGNITIONS: MagazineRecognition[] = [
  {
    id: 'rec-1',
    category: 'Tập thể xuất sắc',
    honoreeName: 'DREAM TECH',
    roleOrDept: 'Khối sản xuất SMT & FPCB',
    vendorId: 'DREAM TECH',
    period: 'Tháng 12/2026',
    achievement: 'Dẫn đầu hiệu suất toàn khối (OEE 95%), Zero sự cố an toàn và tích cực chia sẻ mô hình cải tiến SMED.',
    photoUrl: NHIP_CAU_IMAGES.teamBuilding,
    isSpotlight: true,
    isDemo: true,
  },
  {
    id: 'rec-2',
    category: 'Gương mặt tiêu biểu',
    honoreeName: 'Hoàng Thị Lan Anh',
    roleOrDept: 'Tổ trưởng CNC Ca Đêm',
    vendorId: 'KTECH',
    period: 'Tháng 12/2026',
    achievement: 'Luôn tận tâm hướng dẫn nhân sự mới và đề xuất giải pháp phân loại nhanh dao cắt mòn.',
    photoUrl: NHIP_CAU_IMAGES.inspiringWorker,
    isDemo: true,
  },
  {
    id: 'rec-3',
    category: 'Nhân viên xuất sắc',
    honoreeName: 'Nguyễn Văn Tài',
    roleOrDept: 'Trưởng chuyền KHV-L01',
    vendorId: 'KHV',
    period: 'Tháng 12/2026',
    achievement: 'Đạt 100% kế hoạch giao hàng đúng hạn suốt 6 tuần liên tiếp với tỷ lệ lỗi nội bộ thấp kỷ lục.',
    photoUrl: NHIP_CAU_IMAGES.safetyCulture,
    isDemo: true,
  },
  {
    id: 'rec-4',
    category: 'Sáng kiến cải tiến',
    honoreeName: 'Nhóm Cải tiến 5S – Zone 2',
    roleOrDept: 'Đội Tự động hóa & An toàn',
    vendorId: 'HSTEC',
    period: 'Quý IV/2026',
    achievement: 'Tối ưu đường dẫn khí nén và đèn chiếu sáng, tiết kiệm 14% điện năng tiêu thụ mỗi tháng.',
    photoUrl: NHIP_CAU_IMAGES.treePlanting,
    isDemo: true,
  },
  {
    id: 'rec-5',
    category: 'Thành tích nổi bật',
    honoreeName: 'Đội Hỗ trợ Kỹ thuật HJVN',
    roleOrDept: '14 Kỹ thuật viên cơ động',
    vendorId: 'HOJEONG VINA',
    period: 'Tháng 12/2026',
    achievement: 'Chủ động điều động hỗ trợ nhà máy bạn DAAL ổn định dây chuyền trong mùa cao điểm cuối năm.',
    photoUrl: NHIP_CAU_IMAGES.sportsFootball,
    isDemo: true,
  },
];

export const DEFAULT_VENDOR_COLORS = [
  '#1E3A8A',
  '#C2410C',
  '#0F766E',
  '#B91C1C',
  '#15803D',
  '#1D4ED8',
  '#0369A1',
];

export function getVendorCommunityMeta(vendorId: VendorId, index = 0) {
  return (
    VENDOR_COMMUNITY_PROFILES[vendorId] || {
      tagline: 'Đồng hành phát triển – Kết nối bền lâu',
      intro: `Kênh cộng đồng chính thức của ${vendorId} trong hệ sinh thái Outsourcing Group Vietnam.`,
      accentColor: DEFAULT_VENDOR_COLORS[index % DEFAULT_VENDOR_COLORS.length],
      accentBg: '#FAF7F0',
      achievements: ['Tham gia đầy đủ các hoạt động kết nối & an toàn 7 Vendor'],
    }
  );
}

const isLegacyMachineImage = (url?: string) =>
  !url || /\/src\/assets\/images\/(mach_|kaizen_)/.test(url);

const INITIAL_ARTICLE_MAP = new Map(INITIAL_MAGAZINE_ARTICLES.map((a) => [a.id, a]));
const INITIAL_EVENT_MAP = new Map(INITIAL_MAGAZINE_EVENTS.map((e) => [e.id, e]));
const INITIAL_GALLERY_MAP = new Map(INITIAL_MAGAZINE_GALLERY.map((g) => [g.id, g]));
const INITIAL_REC_MAP = new Map(INITIAL_MAGAZINE_RECOGNITIONS.map((r) => [r.id, r]));

export function migrateMagazineArticles(
  articles: MagazineArticle[] | undefined
): MagazineArticle[] {
  if (!Array.isArray(articles) || articles.length === 0) return INITIAL_MAGAZINE_ARTICLES;
  return articles.map((art) => {
    const seed = INITIAL_ARTICLE_MAP.get(art.id);
    if (!seed) return art;
    const coverImage = isLegacyMachineImage(art.coverImage) ? seed.coverImage : art.coverImage;
    const galleryImages =
      Array.isArray(art.galleryImages) && art.galleryImages.some((u) => isLegacyMachineImage(u))
        ? seed.galleryImages
        : art.galleryImages;
    if (coverImage === art.coverImage && galleryImages === art.galleryImages) return art;
    return { ...art, coverImage, galleryImages };
  });
}

export function migrateMagazineEvents(events: MagazineEvent[] | undefined): MagazineEvent[] {
  if (!Array.isArray(events) || events.length === 0) return INITIAL_MAGAZINE_EVENTS;
  return events.map((ev) => {
    const seed = INITIAL_EVENT_MAP.get(ev.id);
    if (seed && isLegacyMachineImage(ev.coverImage)) {
      return { ...ev, coverImage: seed.coverImage };
    }
    return ev;
  });
}

export function migrateMagazineGallery(
  gallery: MagazineGalleryItem[] | undefined
): MagazineGalleryItem[] {
  if (!Array.isArray(gallery) || gallery.length === 0) return INITIAL_MAGAZINE_GALLERY;
  return gallery.map((item) => {
    const seed = INITIAL_GALLERY_MAP.get(item.id);
    if (seed && isLegacyMachineImage(item.imageUrl)) {
      return {
        ...item,
        imageUrl: seed.imageUrl,
        albumName: seed.albumName,
        caption: seed.caption,
        eventId: seed.eventId,
        vendorId: seed.vendorId,
      };
    }
    return item;
  });
}

export function migrateMagazineRecognitions(
  recs: MagazineRecognition[] | undefined
): MagazineRecognition[] {
  if (!Array.isArray(recs) || recs.length === 0) return INITIAL_MAGAZINE_RECOGNITIONS;
  return recs.map((r) => {
    const seed = INITIAL_REC_MAP.get(r.id);
    if (seed && isLegacyMachineImage(r.photoUrl)) {
      return { ...r, photoUrl: seed.photoUrl };
    }
    return r;
  });
}
