import type { PortfolioState, ServiceItem, StoryScene } from '../types/portfolio';

export const BRAND_LOGO_URL = '/assets/aistudio/se_2_25fe72f0.png';

export const HERO_STUDIO_BG_URL = '/assets/aistudio/hero-studio.webp';
export const HERO_STUDIO_BG_FALLBACK_URL =
  '/assets/aistudio/Cinematic_Editor_s_Red_Noir_Studio_162da530.png';

export const SAMIR_CUTOUT_PORTRAIT_URL =
  '/assets/aistudio/CFDB9CFD-F58A-4947-B8AE-A4A8187BBAB9-Photoroom_8d702a8e.png';

export const SAMIR_COLLAGE_REFERENCE_URL =
  '/assets/aistudio/6AB7FAF3-1E25-488B-B0C9-A6FF5792580A_1949a1b7.jpeg';

export const ABOUT_CAIRO_IMAGE_URL =
  '/src/assets/images/about_cairo_horizon_1798335180254.jpg';

export const SHOWREEL_POSTER_URL =
  '/src/assets/images/showreel_poster_universe_1798335181815.jpg';

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'srv-video-editing',
    title: 'Video Editing',
    titleAr: 'مونتاج الفيديو',
    description:
      'Clean, engaging video editing focused on storytelling, pacing, and emotional rhythm across YouTube, social media, and film-inspired content.',
    descriptionAr:
      'مونتاج فيديو يركز على السرد القصصي والإيقاع البصري والتأثير العاطفي لفيديوهات يوتيوب والسوشيال ميديا والمحتوى السينمائي.',
    deliverables: [
      'Cinematic & YouTube editing',
      'Reels & TikTok short-form edits',
      'Social media & promotional cuts',
      'Film-related storytelling videos',
    ],
    deliverablesAr: [
      'مونتاج سينمائي وفيديوهات يوتيوب',
      'فيديوهات ريلز وتيك توك قصيرة',
      'مونتاج السوشيال ميديا والفيديوهات الترويجية',
      'فيديوهات السرد القصصي المرتبطة بالأفلام',
    ],
    icon: 'video',
    displayOrder: 1,
  },
  {
    id: 'srv-graphic-design',
    title: 'Graphic Design',
    titleAr: 'التصميم الجرافيكي',
    description:
      'Bold visual design built to capture attention and communicate ideas clearly across digital campaigns and creative projects.',
    descriptionAr:
      'تصميم جرافيك جريء يلفت الانتباه ويوصل الفكرة بوضوح عبر الحملات الرقمية والمشاريع الإبداعية.',
    deliverables: [
      'Editorial & key-art compositions',
      'Promotional digital graphics',
      'Visual layout & typography',
      'Creative concept packaging',
    ],
    deliverablesAr: [
      'تكوينات بصرية وفنية مخصصة',
      'تصاميم رقمية ترويجية',
      'تنسيق بصري وتايبوجرافي',
      'تقديم بصري متكامل للأفكار',
    ],
    icon: 'design',
    displayOrder: 2,
  },
  {
    id: 'srv-movie-posters',
    title: 'Movie Posters',
    titleAr: 'بوسترات الأفلام',
    description:
      'Atmospheric movie posters and film-inspired key art rooted in composition, mood lighting, and visual drama.',
    descriptionAr:
      'بوسترات أفلام وتصاميم مستوحاة من السينما تعتمد على التكوين الدرامي والإضاءة وصناعة الأجواء البصرية.',
    deliverables: [
      'Original movie & short-film posters',
      'Alternative cinema poster art',
      'Series & documentary key art',
      'Print-ready & digital formats',
    ],
    deliverablesAr: [
      'بوسترات أفلام وأفلام قصيرة',
      'بوسترات بديلة مستوحاة من السينما',
      'بوسترات سلاسل ووثائقيات',
      'نسخ رقمية وجاهزة للطباعة',
    ],
    icon: 'poster',
    displayOrder: 3,
  },
  {
    id: 'srv-film-content',
    title: 'Film Content Creation',
    titleAr: 'صناعة المحتوى السينمائي',
    description:
      'Creative digital content inspired by cinema, movie culture, and visual storytelling — crafted for audiences who love films.',
    descriptionAr:
      'محتوى رقمي إبداعي مستوحى من عالم السينما والأفلام وثقافتها البصرية، موجه للجمهور المحب للسينما.',
    deliverables: [
      'Movie-inspired video concepts',
      'Cinematic visual storytelling',
      'Film culture social content',
      'Story & pacing direction',
    ],
    deliverablesAr: [
      'أفكار محتوى مستوحاة من الأفلام',
      'سرد قصصي بصري سينمائي',
      'محتوى ثقافة السينما للمنصات',
      'توجيه الإيقاع والهوية البصرية',
    ],
    icon: 'film',
    displayOrder: 4,
  },
  {
    id: 'srv-social-visuals',
    title: 'Social Media Visuals',
    titleAr: 'تصاميم السوشيال ميديا',
    description:
      'Scroll-stopping posts, carousels, and campaign graphics tailored for Instagram, TikTok, and digital creators.',
    descriptionAr:
      'تصاميم ومنشورات وكاروسيلات جذابة مصممة خصيصاً لإنستجرام وتيك توك وصناع المحتوى.',
    deliverables: [
      'Feed posts & story sets',
      'Carousel visual storytelling',
      'Launch & promo graphics',
      'Consistent series look',
    ],
    deliverablesAr: [
      'منشورات وتصاميم ستوري',
      'كاروسيلات سرد بصري',
      'تصاميم إطلاق وترويج',
      'هوية متناسقة لسلاسل المحتوى',
    ],
    icon: 'social',
    displayOrder: 5,
  },
  {
    id: 'srv-youtube-thumbnails',
    title: 'YouTube Thumbnails',
    titleAr: 'صور مصغرة لليوتيوب',
    description:
      'High-contrast YouTube thumbnails focused on clear subjects, emotional hooks, and strong storytelling readability at any size.',
    descriptionAr:
      'صور مصغرة عالية التباين لليوتيوب تركز على وضوح الفكرة والانطباع الأول وسهولة القراءة على كل الشاشات.',
    deliverables: [
      'Custom composited thumbnails',
      'Story-driven visual hooks',
      'Bold readable typography',
      'Series-ready visual style',
    ],
    deliverablesAr: [
      'تركيب بصري مخصص للصورة المصغرة',
      'أفكار بصرية تجذب النقر',
      'تايبوجرافي قوي وواضح',
      'أسلوب متناسق للقنوات والسلاسل',
    ],
    icon: 'thumbnail',
    displayOrder: 6,
  },
];

export const DEFAULT_STORY_SCENES: StoryScene[] = [
  {
    id: 'scene-metro-entrance',
    order: 1,
    kicker: 'Scene 01 · Cairo, Night',
    kickerAr: 'المشهد 01 · القاهرة، ليلاً',
    title: 'The Metro Entrance',
    titleAr: 'مدخل المترو',
    caption:
      'Descending below the noise of Cairo beneath a glowing red marquee — every film begins with a single step into the dark.',
    captionAr:
      'النزول من صخب القاهرة تحت إضاءة حمراء خافتة — كل فيلم عظيم يبدأ بخطوة واحدة نحو الظلام.',
    artworkUrl: '',
  },
  {
    id: 'scene-inside-metro',
    order: 2,
    kicker: 'Scene 02 · Underground Platform',
    kickerAr: 'المشهد 02 · رصيف المترو',
    title: 'Inside the Metro',
    titleAr: 'داخل محطة المترو',
    caption:
      'Tiled arches, sodium lamps humming overhead, and twin headlights cutting through the tunnel dust like a projector beam.',
    captionAr:
      'أقواس مبلطة، إضاءة دافئة، وكشافات القطار تخترق عتمة النفق كشعاع بروجيكتور سينمائي.',
    artworkUrl: '',
  },
  {
    id: 'scene-moving-train',
    order: 3,
    kicker: 'Scene 03 · Carriage Frame',
    kickerAr: 'المشهد 03 · داخل العربة',
    title: 'The Moving Train',
    titleAr: 'القطار المتحرك',
    caption:
      'Inside the carriage, silhouettes drift past flickering window reflections while the city blurs by at 24 frames per second.',
    captionAr:
      'داخل العربة تمر الظلال وانعكاسات النوافذ بينما تنساب أضواء المدينة بإيقاع 24 كادراً في الثانية.',
    artworkUrl: '',
  },
  {
    id: 'scene-cairo-streets',
    order: 4,
    kicker: 'Scene 04 · Old Cairo',
    kickerAr: 'المشهد 04 · شوارع القاهرة القديمة',
    title: 'Cairo Streets',
    titleAr: 'شوارع القاهرة',
    caption:
      'Emerging into historic alleys, mashrabiya balconies, glowing signage, and night lanterns — where everyday stories wait for a lens.',
    captionAr:
      'الخروج إلى أزقة القاهرة القديمة وشرفات المشربية والفوانيس المضيئة — حيث تنتظر الحكايات عدسة تلتقطها.',
    artworkUrl: '',
  },
  {
    id: 'scene-creative-world',
    order: 5,
    kicker: 'Scene 05 · The Shift',
    kickerAr: 'المشهد 05 · التحوّل الإبداعي',
    title: 'The Creative World',
    titleAr: 'العالم الإبداعي',
    caption:
      'The street bends into imagination. Film strips unfurl through the night sky, movie posters float overhead, and raw footage turns into rhythm.',
    captionAr:
      'يتحول الشارع إلى خيال بصري: أشرطة فيلم تعبر السماء وبوسترات سينمائية تحلّق وتتحول اللقطات إلى إيقاع.',
    artworkUrl: '',
  },
  {
    id: 'scene-editing-universe',
    order: 6,
    kicker: 'Scene 06 · Arrival',
    kickerAr: 'المشهد 06 · الوصول',
    title: 'The Editing Universe',
    titleAr: 'عالم المونتاج',
    caption:
      'Posters rise like towers, video frames glow like windows, and editing timelines form the road straight into Samir’s selected work.',
    captionAr:
      'ترتفع البوسترات كالمباني، وتضيء الكادرات كالنوافذ، وتمتد خطوط التايم لاين كطريق يقودك مباشرة لمعرض الأعمال.',
    artworkUrl: '',
  },
];

export const DEFAULT_PORTFOLIO_STATE: PortfolioState = {
  profile: {
    name: 'Samir Ehab',
    nameAr: 'سمير إيهاب',
    brand: 'The Editing Universe',
    brandAr: 'عالم المونتاج',
    title: 'Video Editor & Visual Designer',
    titleAr: 'مونتير فيديو ومصمم بصري وصانع محتوى سينمائي',
    heroHeadline: 'EVERY FRAME HAS A STORY.',
    heroHeadlineAr: 'كل كادر وراه حكاية.',
    heroSubheadline:
      'I turn ideas into cinematic experiences through editing, design, and visual storytelling.',
    heroSubheadlineAr:
      'بحوّل الأفكار لتجارب بصرية وسينمائية من خلال المونتاج والتصميم وسرد القصص.',
    heroBackgroundUrl: HERO_STUDIO_BG_URL,
    logoUrl: BRAND_LOGO_URL,
  },
  services: DEFAULT_SERVICES,
  storyScenes: DEFAULT_STORY_SCENES,
  about: {
    headline: 'Every frame has a story.',
    headlineAr: 'كل كادر وراه حكاية.',
    leadParagraph:
      'Samir Ehab is an Egyptian video editor, graphic designer, and film content creator based in Giza, Egypt.',
    leadParagraphAr:
      'سمير إيهاب مونتير فيديو ومصمم جرافيك وصانع محتوى سينمائي مصري مقيم في الجيزة، مصر.',
    storyParagraph:
      'His creative journey started with movie posters and visual design, gradually expanding into video editing and online content creation. He enjoys exploring the relationship between visuals, storytelling, rhythm, and emotion. His goal is to create work that captures attention, communicates ideas, and leaves an impression.',
    storyParagraphAr:
      'بدأت رحلته الإبداعية مع بوسترات الأفلام والتصميم البصري، ثم توسّعت تدريجياً لتشمل مونتاج الفيديو وصناعة المحتوى على الإنترنت. يستمتع باستكشاف العلاقة بين الصورة والحكاية والإيقاع والمشاعر، وهدفه تقديم أعمال تلفت الانتباه، توصل الفكرة، وتترك أثراً.',
    portraitUrl: SAMIR_CUTOUT_PORTRAIT_URL,
    age: 23,
    nationality: 'Egyptian',
    nationalityAr: 'مصري',
    location: 'Giza, Egypt',
    locationAr: 'الجيزة، مصر',
    roles: ['Video Editor', 'Graphic Designer', 'Film Content Creator'],
    rolesAr: ['مونتير فيديو', 'مصمم جرافيك', 'صانع محتوى سينمائي'],
  },
  showreel: {
    title: 'Watch My Showreel',
    titleAr: 'شاهد الشوريل',
    subtitle: 'A curated reel showcase ready to feature my latest video editing and film content.',
    subtitleAr: 'مساحة مخصصة لاستعراض أحدث أعمالي في مونتاج الفيديو وصناعة المحتوى السينمائي.',
    videoUrl: '',
    posterUrl: SHOWREEL_POSTER_URL,
    durationLabel: 'Replace with your reel',
    durationLabelAr: 'جاهز لاستبدال الفيديو',
    note: 'No showreel video has been uploaded yet. Add an MP4, YouTube, or Vimeo URL — or upload a reel directly — from the Admin Dashboard.',
    noteAr: 'لم يُرفع فيديو شوريل حقيقي بعد. يمكنك إضافة رابط MP4 أو يوتيوب أو فيميو — أو رفع الفيديو مباشرة — من لوحة التحكم.',
  },
  skills: [
    {
      id: 'sk-premiere',
      name: 'Adobe Premiere Pro',
      nameAr: 'Adobe Premiere Pro',
      group: 'Software Suite',
      shortNote: 'Timeline editing, storytelling pacing, audio sync, and clean export delivery.',
      shortNoteAr: 'مونتاج التايم لاين وضبط الإيقاع القصصي ومزامنة الصوت وتصدير الفيديوهات.',
      tag: 'Pr',
      displayOrder: 1,
    },
    {
      id: 'sk-photoshop',
      name: 'Adobe Photoshop',
      nameAr: 'Adobe Photoshop',
      group: 'Software Suite',
      shortNote: 'Movie poster compositing, YouTube thumbnails, visual lighting, and digital graphics.',
      shortNoteAr: 'تركيب بوسترات الأفلام وتصميم الصور المصغرة والإضاءة والتصاميم الرقمية.',
      tag: 'Ps',
      displayOrder: 2,
    },
    {
      id: 'sk-illustrator',
      name: 'Adobe Illustrator',
      nameAr: 'Adobe Illustrator',
      group: 'Software Suite',
      shortNote: 'Clean graphic elements, logo assets, typography systems, and visual layouts.',
      shortNoteAr: 'عناصر جرافيك نظيفة، شعارات، أنظمة خطوط وتوزيع بصري دقيق.',
      tag: 'Ai',
      displayOrder: 3,
    },
    {
      id: 'sk-capcut',
      name: 'CapCut',
      nameAr: 'CapCut',
      group: 'Software Suite',
      shortNote: 'Fast-paced short-form editing, vertical Reels and TikTok cuts, and crisp captions.',
      shortNoteAr: 'مونتاج سريع للفيديوهات القصيرة والريلز والتيك توك وإضافة النصوص.',
      tag: 'Cc',
      displayOrder: 4,
    },
    {
      id: 'sk-video-editing',
      name: 'Video Editing',
      nameAr: 'مونتاج الفيديو',
      group: 'Creative Discipline',
      shortNote: 'Structuring clips into engaging stories with clear rhythm and viewer focus.',
      shortNoteAr: 'تنظيم اللقطات وتحويلها لقصة جذابة بإيقاع واضح يحافظ على انتباه المشاهد.',
      tag: '01',
      displayOrder: 5,
    },
    {
      id: 'sk-graphic-design',
      name: 'Graphic Design',
      nameAr: 'التصميم الجرافيكي',
      group: 'Creative Discipline',
      shortNote: 'Movie posters, social media designs, promotional graphics, and bold thumbnails.',
      shortNoteAr: 'بوسترات أفلام وتصاميم سوشيال ميديا ومواد ترويجية وصور مصغرة واضحة.',
      tag: '02',
      displayOrder: 6,
    },
    {
      id: 'sk-storytelling',
      name: 'Visual Storytelling',
      nameAr: 'السرد البصري',
      group: 'Creative Discipline',
      shortNote: 'Turning ideas into emotional visual sequences that connect with audiences.',
      shortNoteAr: 'تحويل الأفكار إلى مشاهد بصرية مترابطة تترك انطباعاً لدى الجمهور.',
      tag: '03',
      displayOrder: 7,
    },
    {
      id: 'sk-cinematic',
      name: 'Cinematic Editing',
      nameAr: 'المونتاج السينمائي',
      group: 'Creative Discipline',
      shortNote: 'Measured pacing, mood-driven cuts, and storytelling inspired by film language.',
      shortNoteAr: 'إيقاع متوازن وقطعات تخدم المزاج العام مستوحاة من لغة السينما.',
      tag: '04',
      displayOrder: 8,
    },
    {
      id: 'sk-production',
      name: 'Creative Content Production',
      nameAr: 'صناعة المحتوى الإبداعي',
      group: 'Creative Discipline',
      shortNote: 'Shaping concepts, visuals, and final video packaging for online platforms.',
      shortNoteAr: 'تطوير الأفكار والهوية البصرية وتجهيز المحتوى للنشر على المنصات الرقمية.',
      tag: '05',
      displayOrder: 9,
    },
  ],
  contact: {
    email: 'samirehab96@gmail.com',
    whatsappNumber: '',
    locationLabel: 'Giza, Egypt · Available Worldwide (Remote)',
    locationLabelAr: 'الجيزة، مصر · متاح للعمل عن بُعد حول العالم',
    availabilityLabel: 'Open for agencies, brands, creators, production teams, and editing roles',
    availabilityLabelAr: 'متاح للتعاون مع الوكالات، العلامات التجارية، صناع المحتوى، وفرص العمل الإبداعي',
    defaultCurrency: 'USD',
    socials: [
      { label: 'Instagram', url: '' },
      { label: 'TikTok', url: '' },
      { label: 'YouTube', url: '' },
      { label: 'Behance', url: '' },
      { label: 'LinkedIn', url: '' },
    ],
  },
  projects: [
    {
      id: 'demo-proj-01',
      title: 'Horizon Sci-Fi Poster Slot',
      titleAr: 'نموذج بوستر سينمائي خيال علمي',
      category: 'Movie Posters',
      shortDescription:
        'Demo placeholder ready to showcase your movie poster compositions and film-inspired visual artwork.',
      shortDescriptionAr:
        'نموذج تجريبي جاهز للاستبدال بأعمالك الحقيقية في تصميم بوسترات الأفلام والتصاميم السينمائية.',
      details:
        'This is a clearly labeled demonstration slot — not a real client project. Open the Admin Dashboard to upload your original movie poster artwork, edit both English and Arabic titles, and publish it live.',
      detailsAr:
        'هذا نموذج توضيحي قابل للاستبدال وليس عملاً لعميل حقيقي. افتح لوحة التحكم لرفع بوستر فيلم من أعمالك الأصلية وتعديل العنوان والوصف بالعربية والإنجليزية.',
      thumbnailUrl: '/src/assets/images/work_space_poster_1798335181242.jpg',
      mediaUrl: '/src/assets/images/work_space_poster_1798335181242.jpg',
      mediaType: 'image',
      externalUrl: '',
      displayOrder: 1,
      published: true,
      isPlaceholder: true,
      artStyle: 'cinema-frame',
      accentTone: 'silver',
      durationLabel: 'Demo Slot · Poster',
      durationLabelAr: 'نموذج · بوستر',
      aspectRatio: '3:4',
      toolsUsed: ['Adobe Photoshop', 'Visual Storytelling'],
      updatedAt: '2026-12-27T00:00:00.000Z',
    },
    {
      id: 'demo-proj-02',
      title: 'Cinematic Editing Showcase',
      titleAr: 'نموذج مونتاج فيديو سينمائي',
      category: 'Video Editing',
      shortDescription:
        'Demo placeholder for YouTube, film-related, or promotional video editing projects.',
      shortDescriptionAr:
        'نموذج تجريبي مخصص لاستعراض مشاريع مونتاج الفيديو لليوتيوب أو المحتوى السينمائي أو الترويجي.',
      details:
        'Built to hold a real video editing project. Replace the title, summary, thumbnail, and video URL (MP4, YouTube, or Vimeo) in the Admin Dashboard.',
      detailsAr:
        'مساحة مجهزة لعرض مشروع مونتاج فيديو حقيقي. استبدل العنوان والوصف والصورة المصغرة ورابط الفيديو من لوحة التحكم.',
      thumbnailUrl: '/src/assets/images/work_editing_suite_1798335183202.jpg',
      mediaUrl: '',
      mediaType: 'video',
      externalUrl: '',
      displayOrder: 2,
      published: true,
      isPlaceholder: true,
      artStyle: 'timeline-edit',
      accentTone: 'amber',
      durationLabel: 'Demo Slot · Video',
      durationLabelAr: 'نموذج · فيديو',
      aspectRatio: '16:9',
      toolsUsed: ['Adobe Premiere Pro', 'Cinematic Editing'],
      updatedAt: '2026-12-27T00:00:00.000Z',
    },
    {
      id: 'demo-proj-03',
      title: 'Visual Design & Key Art Slot',
      titleAr: 'نموذج تصميم جرافيك وهوية بصرية',
      category: 'Graphic Design',
      shortDescription:
        'Demo placeholder for social media graphics, promotional designs, and digital compositions.',
      shortDescriptionAr:
        'نموذج تجريبي جاهز لعرض تصاميم السوشيال ميديا والمواد الترويجية والتركيبات البصرية.',
      details:
        'Replace this slot with your real graphic design exports and visual campaign artwork through the Admin Dashboard.',
      detailsAr:
        'استبدل هذا النموذج بتصاميمك الحقيقية وأعمالك الجرافيكية مباشرة من لوحة التحكم.',
      thumbnailUrl: '',
      mediaUrl: '',
      mediaType: 'image',
      externalUrl: '',
      displayOrder: 3,
      published: true,
      isPlaceholder: true,
      artStyle: 'poster-grid',
      accentTone: 'slate',
      durationLabel: 'Demo Slot · Design',
      durationLabelAr: 'نموذج · تصميم',
      aspectRatio: '4:3',
      toolsUsed: ['Adobe Photoshop', 'Adobe Illustrator'],
      updatedAt: '2026-12-27T00:00:00.000Z',
    },
    {
      id: 'demo-proj-04',
      title: 'Film Culture Content Slot',
      titleAr: 'نموذج محتوى سينمائي',
      category: 'Film Content',
      shortDescription:
        'Replaceable placeholder for cinema-inspired videos, movie discussions, and visual storytelling reels.',
      shortDescriptionAr:
        'مساحة قابلة للاستبدال لعرض فيديوهاتك ومنشوراتك المستوحاة من عالم السينما والأفلام.',
      details:
        'Upload your real film-related content links and thumbnails here from the Admin Dashboard.',
      detailsAr:
        'أضف روابط وصور محتواك السينمائي الحقيقي هنا عبر لوحة التحكم.',
      thumbnailUrl: '',
      mediaUrl: '',
      mediaType: 'video',
      externalUrl: '',
      displayOrder: 4,
      published: true,
      isPlaceholder: true,
      artStyle: 'film-reel',
      accentTone: 'silver',
      durationLabel: 'Demo Slot · Film',
      durationLabelAr: 'نموذج · سينما',
      aspectRatio: '16:9',
      toolsUsed: ['Adobe Premiere Pro', 'Creative Content Production'],
      updatedAt: '2026-12-27T00:00:00.000Z',
    },
    {
      id: 'demo-proj-05',
      title: 'YouTube Thumbnail Series Slot',
      titleAr: 'نموذج صور مصغرة لليوتيوب',
      category: 'Thumbnails',
      shortDescription:
        'Replaceable placeholder for high-contrast YouTube thumbnails focused on clear subjects and story hooks.',
      shortDescriptionAr:
        'مساحة قابلة للاستبدال لعرض الصور المصغرة المصممة لليوتيوب بأسلوب واضح وجذاب.',
      details:
        'Upload your real YouTube thumbnail exports here. No client names or invented statistics are used.',
      detailsAr:
        'ارفع نماذج الصور المصغرة الحقيقية من أعمالك هنا. لا توجد أسماء عملاء أو أرقام وهمية.',
      thumbnailUrl: '',
      mediaUrl: '',
      mediaType: 'image',
      externalUrl: '',
      displayOrder: 5,
      published: true,
      isPlaceholder: true,
      artStyle: 'thumbnail-pair',
      accentTone: 'amber',
      durationLabel: 'Demo Slot · 16:9',
      durationLabelAr: 'نموذج · 16:9',
      aspectRatio: '16:9',
      toolsUsed: ['Adobe Photoshop', 'Graphic Design'],
      updatedAt: '2026-12-27T00:00:00.000Z',
    },
    {
      id: 'demo-proj-06',
      title: 'Visual Experiment Slot',
      titleAr: 'نموذج تجربة إبداعية بصرية',
      category: 'Creative Experiments',
      shortDescription:
        'Replaceable placeholder for creative visual tests, editing experiments, and conceptual designs.',
      shortDescriptionAr:
        'مساحة قابلة للاستبدال لعرض تجاربك البصرية واختبارات المونتاج والتصاميم المفاهيمية.',
      details:
        'Reserve this category for personal creative experiments and visual ideas you want to share.',
      detailsAr:
        'خصص هذه الفئة لتجاربك الشخصية وأفكارك الإبداعية الجديدة التي تريد مشاركتها.',
      thumbnailUrl: '',
      mediaUrl: '',
      mediaType: 'image',
      externalUrl: '',
      displayOrder: 6,
      published: true,
      isPlaceholder: true,
      artStyle: 'grade-scope',
      accentTone: 'slate',
      durationLabel: 'Demo Slot · Concept',
      durationLabelAr: 'نموذج · تجربة',
      aspectRatio: '16:9',
      toolsUsed: ['CapCut', 'Adobe Photoshop'],
      updatedAt: '2026-12-27T00:00:00.000Z',
    },
  ],
  updatedAt: '2026-12-27T00:00:00.000Z',
};
