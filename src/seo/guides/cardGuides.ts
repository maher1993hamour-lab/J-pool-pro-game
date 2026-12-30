import type {BilingualGameGuide} from './types';

export const CARD_GAME_GUIDES: Record<string, BilingualGameGuide> = {
  solitaire: {
    titleAr: 'سوليتير الكلاسيكية',
    titleEn: 'Klondike Solitaire',
    aboutAr:
      'استمتع بأشهر ألعاب الورق الفردية في لعبة سوليتير كلوندايك الكلاسيكية المجانية أونلاين بدون تحميل على JuzoorPlay. توفر اللعبة وضع سحب ورقة واحدة أو ثلاث أوراق مع واجهة واضحة مريحة للعين وإحصائيات انتصارات محفوظة محلياً وأزرار تراجع وتلميح ذكي وإكمال تلقائي سريع.',
    aboutEn:
      'Enjoy the world’s favorite solo card classic in Klondike Solitaire free online without download on JuzoorPlay. Designed with crisp legible cards, toggleable Draw 1 and Draw 3 difficulty modes, unlimited undo, smart move hints, and instant auto-complete, every relaxing round tracks your best statistics locally.',
    controlsAr:
      'اسحب الأوراق أو انقر لنقلها فوق الأعمدة السبعة بترتيب تنازلي وألوان متناوبة بين الأحمر والأسود لكشف الأوراق المقلوبة. اسحب الآص والأوراق المتسلسلة صعوداً حسب النوع إلى القمم الأربع العلوية، واستعن بزر التراجع أو التلميح أو كومة السحب في الزاوية في أي وقت.',
    controlsEn:
      'Drag or tap cards onto the seven tableau columns in descending alternating red-and-black sequence to uncover hidden face-down cards. Move Aces upward onto the four foundation slots in ascending suit order from Ace to King, utilizing the draw pile, Undo, and Hint controls freely.',
    proTipsAr:
      'أعطِ الأولوية دائماً لكشف الأوراق المغلقة في الأعمدة الأطول قبل سحب بطاقات جديدة من الكومة الاحتياطية. لا تترك خانة فارغة دون توفر شايب جاهز للاستفادة منها، وتجنّب رفع أوراق صغيرة مبكراً إلى القمم العليا إذا كنت ما زلت تحتاجها لربط أوراق وسطية في الطاولة.',
    proTipsEn:
      'Prioritize revealing face-down cards inside the deepest tableau columns before flipping fresh stock cards. Avoid emptying a column unless you hold an immediate King ready to fill it, and keep low red or black cards on the board slightly longer when bridging mid-rank moves.',
  },
  tarneeb: {
    titleAr: 'الطرنيب التقليدي',
    titleEn: 'Classic Tarneeb',
    aboutAr:
      'العب النسخة الأصيلة من لعبة الطرنيب التقليدي المجانية أونلاين بدون تحميل على منصة JuzoorPlay. تتواجه فيها أربعة لاعبين ضمن فريقين متقابلين باستخدام مجموعة من 52 ورقة بدون جوكر وفق قوانين المزايدة من 7 إلى 13 لطشة حتى الوصول إلى 31 نقطة ضد الذكاء الاصطناعي أو الأصدقاء.',
    aboutEn:
      'Play authentic partnership bidding in Classic Tarneeb free online without download on JuzoorPlay. Compete in 4-player, 2-team matches using a standard 52-card deck without jokers, bidding between 7 and 13 tricks to set the Trump suit and racing first to 31 points against AI or online friends.',
    controlsAr:
      'اختر قيمة طلبك في مرحلة المزايدة من 7 حتى 13 أو اضغط تمرير إذا كانت يدك ضعيفة، وعند فوزك بالطلب حدّد نوع الطرنيب الأقوى لديك. في مرحلة اللعب انقر على الورقة المتاحة لتلبيتها على الطاولة مع الالتزام بلون الأرض الأول أو اللعب بالطرنيب عند نفاد اللون.',
    controlsEn:
      'Bid between 7 and 13 tricks during the auction phase or pass on weak hands, and choose your strongest suit as Trump whenever you win the contract. During trick play, tap any highlighted legal card to follow the lead suit or trump when void.',
    proTipsAr:
      'راقب عدد أوراق الطرنيب المتبقية لدى الخصوم بعد كل لطشة ولا تسحب آخر ورقة قوية دون داعٍ، وتذكّر أن ورقة الشريك قد تكون كافية لحسم اللطشة دون إهدار الآص. قدّر قوة يدك بواقعية مع احتساب دعم شريكك في الجولات الافتتاحية لتفادي الخسارة الكبيرة.',
    proTipsEn:
      'Count remaining trump cards carefully across tricks so you know when top honors are safe to cash. Avoid wasting Aces or high trumps on tricks your partner already controls, and factor partner distribution realistically when deciding whether to push a risky eight or nine bid.',
  },
  tarneeb_syrian: {
    titleAr: 'الطرنيب السوري (41)',
    titleEn: 'Syrian Tarneeb (41)',
    aboutAr:
      'استمتع بالتحدي الفردي المثير في لعبة الطرنيب السوري 41 المجانية أونلاين بدون تحميل على JuzoorPlay. تعتمد هذه النسخة الشامية الشهيرة على احتساب النقاط الفردية لكل لاعب حتى 41 نقطة مع نظام الطلبات من 2 إلى 13 ومجموع طاولة أدنى 11 ودوران أصيل عكس عقارب الساعة.',
    aboutEn:
      'Test individual card strategy in Syrian Tarneeb (41) free online without download on JuzoorPlay. Unlike partnership play, this beloved Levantine format scores every player individually toward 41 points, requiring individual 2-to-13 bids totaling at least 11 tricks with authentic counter-clockwise rotation.',
    controlsAr:
      'حدّد طلبك الشخصي بين 2 و13 لطشة مع مراعاة وصول مجموع طلبات الطاولة إلى 11 أو 12 عند بلوغ 30 نقطة، ويختار أعلى طالب نوع الحكم. العب أوراقك عكس عقارب الساعة بالضغط على الورقة القانونية التي تتبع لون الأرض لتحقيق عدد لطشاتك المعلن بدقة.',
    controlsEn:
      'Declare your personal trick contract between 2 and 13 while ensuring the table sum reaches 11 (or 12 once any player passes 30 points), letting the highest bidder choose Trump. Play counter-clockwise by tapping valid suit-following cards to fulfill your exact contract.',
    proTipsAr:
      'في الطرنيب السوري لا يوجد شريك يحميك؛ احسب اللطشات المضمونة فقط واطلب بتوازن كي لا تسقط وتخسر قيمة طلبك كاملة. راقب طلبات الجالسين بعدك خصوصاً عند اقتراب أحدهم من الأربعين، واستخدم أوراق الحكم مبكراً لانتزاع المبادرة والتحكم في مسار الجولة.',
    proTipsEn:
      'In Syrian 41 every player stands alone, so count guaranteed winners conservatively rather than overbidding hopeful side queens. Pay close attention to players sitting near 30 or 40 points, and manage trump leads smartly to secure exact contracts while forcing rivals below theirs.',
  },
  tarneeb_egyptian: {
    titleAr: 'الطرنيب المصري',
    titleEn: 'Egyptian Tarneeb',
    aboutAr:
      'عِش حماس المضاعفات التكتيكية في لعبة الطرنيب المصري المجانية أونلاين بدون تحميل عبر JuzoorPlay. تمتد المواجهة حتى 61 نقطة بنظام الفريقين مع مرحلة الكونترا (x2) والريكو (x4) بعد إعلان الحكم، مما يمنح كل جولة إثارة متضاعفة أمام الذكاء الاصطناعي أو في غرف الأصدقاء.',
    aboutEn:
      'Double the tension in Egyptian Tarneeb free online without download on JuzoorPlay. Played in two partnerships racing to 61 points, this lively variant adds official Contre (x2) and Redouble (x4) phases immediately after Trump selection, turning bold contracts into high-stakes swings against AI or online friends.',
    controlsAr:
      'ابدأ بالمزايدة لاختيار نوع الطرنيب لفريقك، ثم اختر في المرحلة التالية إعلان كونترا لتدبيل نقاط الجولة أو ريكو لمضاعفتها أربع مرات إذا وثقت بقوة يدك. بعد التثبيت، انقر على الأوراق المتاحة لمتابعة اللون أو القطع بالحكم لتحقيق العقد أو إسقاط الفريق المهاجم.',
    controlsEn:
      'Win the opening auction to set Trump for your partnership, then decide during the challenge step whether to declare Contre (x2) or risk a bold Redouble (x4). Once play begins, tap legal cards in hand to follow the led suit or trump cleverly.',
    proTipsAr:
      'لا تتسرع بإعلان الكونترا بمجرد امتلاك ورقتين قويتين ما لم تملك أربع أوراق أو تحكماً واضحاً في نوع الطرنيب لأن الفشل سيضاعف خسارتك. نسّق إشارات اللعب مع شريكك في الألوان الجانبية لحرق أوراق الطالب وإجبار فريق المزايدة على السقوط المدوي.',
    proTipsEn:
      'Never slap a hasty Contre unless you hold genuine trick-stopping control across trump or side honors, because misjudging hands hands massive x2 or x4 points away. Coordinate suit leads to drain opponents’ trumps and break bold contracts cleanly before they cash.',
  },
  tarneeb_jordanian: {
    titleAr: 'الطرنيب الأردني',
    titleEn: 'Jordanian Tarneeb',
    aboutAr:
      'اختبر القواعد الأردنية الأصيلة في لعبة الطرنيب الأردني المجانية أونلاين بدون تحميل على JuzoorPlay. تتميز هذه النسخة بالسباق حتى 61 نقطة وقاعدة كسر الورق عند ضعف اليد دون 4 نقاط صور، بالإضافة إلى مكافآت الطلبات العالية 10–12 والكابوت الحاسم (+26/-26) بدوران عكس عقارب الساعة.',
    aboutEn:
      'Play authentic regional stakes in Jordanian Tarneeb free online without download on JuzoorPlay. Racing to 61 points counter-clockwise, this intense variant features the official weak-hand redeal rule (<4 honor points), doubled payouts on 10-to-12 contracts, and dramatic +26/-26 Kaboot sweeps against AI or friends.',
    controlsAr:
      'افحص أوراقك فور التوزيع؛ وإذا كانت مجموع نقاط صورك أقل من أربع نقاط يمكنك استخدام خيار كسر الورق لإعادة التوزيع بأمان. زايد بجرأة نحو الطلبات العالية إذا امتلكت يداً صلبة، ثم العب أوراقك بالضغط على الورقة القانونية لجمع اللطشات المطلوبة لفريقك.',
    controlsEn:
      'Inspect your opening 13 cards immediately; if your hand totals fewer than 4 honor points, use the Weak-Hand Redeal option cleanly. Bid ambitiously toward 10+ when holding dominant trumps, then tap legal cards counter-clockwise to capture every contract trick and chase Kaboot.',
    proTipsAr:
      'استفد من قاعدة كسر الورق كلما وقعت في يد خالية من الكبار والطرنيب بدلاً من المخاطرة بالبقاء سلبياً طوال الجولة. عند التقدم بطلب 10 أو أكثر احمِ أوراق شريكك الجانبية بتنظيف الطرنيب أولاً لمنع أي قش مفاجئ يفسد المكافأة المضاعفة.',
    proTipsEn:
      'Use the under-4-point redeal rule whenever dealt a dead hand rather than hoping your partner rescues every trick alone. When chasing doubled 10+ contracts or Kaboot sweeps, draw out every rival trump immediately before cashing vulnerable side kings and queens.',
  },
  tarneeb_saudi: {
    titleAr: 'الطرنيب السعودي',
    titleEn: 'Saudi Tarneeb',
    aboutAr:
      'تحدَّ منافسيك وفق القواعد الخليجية في لعبة الطرنيب السعودي المجانية أونلاين بدون تحميل عبر JuzoorPlay. تلتزم النسخة بالسباق حتى 31 نقطة ودوران اللعب عكس عقارب الساعة مع قاعدة إلزام الموزع بطلب 7 عند مرور الجميع ودعم التدبيل التكتيكي x2 واحتساب الطلب بدقة.',
    aboutEn:
      'Compete under crisp Gulf rules in Saudi Tarneeb free online without download on JuzoorPlay. Featuring a 31-point partnership race and counter-clockwise turns, this edition enforces Forced Dealer 7 whenever three players pass, allows defender Double (x2) challenges, and applies strict bid-value scoring.',
    controlsAr:
      'قدّم طلبك أو مرّر الدور بحذر لأن مرور اللاعبين الثلاثة الأوائل يُلزم الموزّع تلقائياً بعقد 7 لطشات وتحديد الطرنيب. يمكن للمدافعين اختيار التدبيل لرفع المخاطرة، وبعدها يضغط كل لاعب على ورقته المناسبة لإدارة اللطشات بدوران عكس عقارب الساعة.',
    controlsEn:
      'Bid wisely or pass carefully knowing that three consecutive passes force the dealer into a mandatory 7-trick contract and Trump call. Defenders may trigger Double (x2) if confident, after which players tap legal cards in turn counter-clockwise toward 31 points.',
    proTipsAr:
      'عندما تجلس قبل الموزّع وتلاحظ يداً ضعيفة لديه، قد يكون تمريرك الذكي سلاحاً يدفعه لطلب السبعة الإلزامي ثم إسقاطه بالتدبيل الفوري. التزم بالعد الدقيق للأوراق لأن النقاط تُحسب بقيمة الطلب المعلن فقط دون مكافآت مجانية على اللطشات الزائدة غير المعلنة من الفريق.',
    proTipsEn:
      'When sitting ahead of a dealer showing weakness, passing strategically forces them into an unwanted 7 contract ripe for a defender Double. Track played suits closely because strict scoring awards only the declared bid value rather than generous extra overtrick payouts.',
  },
  syrian_trex: {
    titleAr: 'تركس السورية',
    titleEn: 'Syrian Trex',
    aboutAr:
      'العب اللعبة الشعبية الأشهر في بلاد الشام عبر لعبة تركس السورية الأصلية المجانية أونلاين بدون تحميل على JuzoorPlay. تخوض المواجهة بأربعة لاعبين و52 ورقة عبر أربع ممالك كاملة والعقود الخمسة الرسمية: اللطوش، الديناري، البنات، شيخ الكبة مع التدبيل، وعقد تركس الحاسم.',
    aboutEn:
      'Master the Levant’s iconic Kingdoms classic in Syrian Trex free online without download on JuzoorPlay. Across 4 Kingdoms and all 5 contracts—Lutoosh, Dinari, Banat (Queens), Sheikh Al-Kibbeh (K♥) with official doubling, and Trex shedding—battle smart AI or friends in private online rooms.',
    controlsAr:
      'يبدأ حامل 7 الكبة (7♥) كأول ملك ليختار أحد العقود الخمسة المتبقية في مملكته. في العقود السلبية انقر على أوراقك لتفادي أخذ اللطوش والديناري والبنات وشيخ الكبة أو قم بتدبيلها، وفي عقد تركس نزّل الأولاد أولاً ثم تخلص من أوراقك في السلاسل المتاحة.',
    controlsEn:
      'The holder of 7♥ opens Kingdom 1 as King and selects any of the five contracts. In penalty contracts, tap cards cleanly to dodge tricks, Diamonds, Queens, and K♥—or double them strategically—while in Trex play Jacks first and shed ascending/descending sequences.',
    proTipsAr:
      'تخلّص من أوراق الكبة المرتفعة فوق العشرة في البداية قبل عقد شيخ الكبة ما لم تنوِ تدبيله بأمان مع حماية كافية. عند اختيارك لعقد تركس راقب الفجوات القريبة من الأولاد بيدك لتُفرغ أوراقك أولاً وتخطف مكافأة +200 نقطة الذهبية بسهولة.',
    proTipsEn:
      'Dump high Hearts above the Ten early during Kingdom play unless you hold safe protection to double Sheikh Al-Kibbeh profitably. Choose the Trex shedding contract whenever your hand connects closely around Jacks and mid-ranks so you empty out first for +200 points.',
  },
  hand: {
    titleAr: 'لعبة هاند (الرامي العربي)',
    titleEn: 'Hand Rummy',
    aboutAr:
      'انغمس في تحدي الرامي العربي الكلاسيكي مع لعبة هاند المجانية أونلاين بدون تحميل على JuzoorPlay. تُلعب الهاند بـ 108 أوراق من مجموعتين كاملتين مع أربع جوكرات ومدقق رياضي دقيق للسيريات والبروكات على 14 ورقة حتى الوصول لإغلاق الهاند بـ -30 أو -60 نقطة.',
    aboutEn:
      'Dive into traditional Middle Eastern rummy in Hand Rummy free online without download on JuzoorPlay. Played with a full 108-card double deck plus 4 Jokers, form valid Runs and Sets across 14 cards verified by an exact partition solver to close the Hand for -30 or -60 points.',
    controlsAr:
      'اسحب ورقة في بداية دورك من الكومة المخفية أو من آخر ورقة مرمية في الأرض حسب استراتيجيتك، ثم رتّب أوراقك بين سيريات متسلسلة من نفس النوع أو بروكات متماثلة الرتبة. عند اكتمال المجموعات دون فائض اضغط إعلان الهاند، أو ارمِ ورقة واحدة لإنهاء الدور.',
    controlsEn:
      'Draw one card on your turn from either the concealed stock or the open discard pile, then organize your 14-card hand into pure Runs and valid Sets with optional Jokers. Discard one unwanted card to end your turn or trigger Close Hand once zero deadwood remains.',
    proTipsAr:
      'لا تكشف نواياك بسحب ورقة من الأرض إلا إذا كانت تغلق لك مجموعة شبه مكتملة، واحتفظ بالجوكر للربط المزدوج القابل للتحويل بين البروكات والسيريات. احسب نقاط الأوراق المتبقية للخصوم وحاول الإغلاق مبكراً لمنعهم من إنقاص نقاطهم الثقيلة.',
    proTipsEn:
      'Avoid revealing what you are collecting by grabbing from the discard pile unless the card directly completes a strong meld. Keep Jokers flexible between Runs and Sets, and push for an early Hand closure whenever rivals are still holding heavy high-value deadwood.',
  },
  hearts: {
    titleAr: 'لعبة القلوب',
    titleEn: 'Hearts',
    aboutAr:
      'استمتع بلعبة الخدع الذكية في لعبة القلوب المجانية أونلاين بدون تحميل عبر منصة JuzoorPlay. تطبق اللعبة كافة القوانين المعتمدة بدءاً من تمرير 3 أوراق بدورة منتظمة، وبداية اللعب بورقة 2 السباتي، وقانون كسر القلوب وتجنب بنت البستوني Q♠ أو تنفيذ ضرب القمر.',
    aboutEn:
      'Outsmart three rivals in Classic Hearts free online without download on JuzoorPlay. Built with authentic rules including rotating 3-card passing cycles, 2♣ opening lead, Hearts Broken protection, and Trick-1 penalty guards, dodge Q♠ and penalty hearts—or risk a thrilling Shoot the Moon.',
    controlsAr:
      'في بداية كل جولة اختر ثلاث أوراق لتمريرها يساراً أو يميناً أو مقابلَتك حسب الدورة، ثم يبدأ صاحب ورقة 2♣ بافتتاح اللطشة الأولى. انقر على ورقة قانونية لمتابعة اللون وتفادي أخذ أوراق القلوب (-1) وبنت البستوني (-13) للبقاء عند أدنى مجموع نقاط.',
    controlsEn:
      'Begin each round by selecting three cards to pass Left, Right, Across, or Hold depending on the cycle, after which 2♣ leads Trick 1. Tap legal suit-following cards to duck beneath high ranks and avoid collecting Hearts (-1) or the deadly Queen of Spades (-13).',
    proTipsAr:
      'مرّر أوراقك العالية الخطرة من البستوني والقلوب أو أفرغ لوناً قصيراً بالكامل في البداية كي تتمكن لاحقاً من التخلص من بنت البستوني على رأس الخصوم. لا تحاول ضرب القمر إلا إذا امتلكت سيطرة حقيقية على معظم الألوان العالية دون ثغرات.',
    proTipsEn:
      'Pass away dangerous high Spades or void a short suit completely during the opening exchange so you can dump the Queen of Spades safely onto opponents later. Attempt a +26 Shoot the Moon sweep only when your hand holds undeniable control across suits.',
  },
  crazy_eights: {
    titleAr: 'الثمانيات المجنونة',
    titleEn: 'Crazy Eights',
    aboutAr:
      'استمتع بجولات عائلية سريعة ومليئة بالمفاجآت في لعبة الثمانيات المجنونة المجانية أونلاين بدون تحميل على JuzoorPlay. تجمع اللعبة من لاعبين إلى أربعة لاعبين مع ورقة 8 البرية لتغيير النوع في أي لحظة وإعادة تدوير الكومة المكشوفة تلقائياً ضد الذكاء الاصطناعي أو الأصدقاء.',
    aboutEn:
      'Race to empty your hand first in Crazy Eights free online without download on JuzoorPlay. Supporting 2 to 4 players against adaptive AI bots or live online rooms, enjoy Wild 8 suit-switching twists, automatic discard reshuffles, and official 100-point scoring in instant browser rounds.',
    controlsAr:
      'العب أي ورقة من يدك تطابق نفس نوع الورقة الظاهرة في الوسط أو نفس رقمها عبر الضغط عليها مباشرة، وإذا لم يتوفر لديك خيار مناسب اسحب من الكومة. عند لعبك ورقة 8 البرية اختر النوع الجديد الذي يناسب ما تبقى معك لتوجيه اللعب لصالحك.',
    controlsEn:
      'Tap any card in your hand matching either the suit or rank of the center discard pile, or draw from the stock pile when stuck. Whenever you play a Wild 8, pick whichever new active suit best aligns with the remaining cards you hold.',
    proTipsAr:
      'تخلّص من أوراق الصور العالية والآص مبكراً لأن نقاطها تُحسب ضدك إذا أنهى خصم آخر يده قبلك. احتفظ بورقة 8 البرية كسلاح طوارئ أخير عند انسداد الألوان أو عند بقاء ورقة واحدة مع المنافس لتغيير النوع ومنعه من الفوز السريع.',
    proTipsEn:
      'Shed high-value face cards early so rivals never catch you holding heavy penalty points if they finish first. Hold back a Wild 8 as an emergency escape card whenever a rival calls last card, letting you swap suits cleanly to disrupt their winning move.',
  },
  blackjack: {
    titleAr: 'بلاك جاك 21',
    titleEn: 'Blackjack 21',
    aboutAr:
      'درّب مهاراتك التكتيكية في لعبة بلاك جاك 21 المجانية أونلاين بدون تحميل على منصة JuzoorPlay بنقاط تدريبية افتراضية مجانية 100% ودون أي أموال حقيقية. تعمل الطاولة بحذاء احترافي من 6 مجموعات (312 ورقة) مع جميع خيارات Hit وStand وDouble Down وSplit للترفيه الآمن.',
    aboutEn:
      'Sharpen classic 21 probability skills in Blackjack 21 free online without download on JuzoorPlay using 100% free virtual practice points with zero real money involved. Dealt from an authentic 6-deck (312-card) shoe, enjoy full Hit, Stand, Double Down, and Pair Split mechanics anytime.',
    controlsAr:
      'حدّد قيمة رهانك بالنقاط الافتراضية المجانية ثم اضغط توزيع لاستلام ورقتيك ومشاهدة ورقة الموزع المكشوفة. استخدم أزرار السحب Hit لطلب ورقة جديدة أو التوقف Stand للاحتفاظ بمجموعك، كما يمكنك المضاعفة Double أو تقسيم الأزواج المتماثلة Split وفق القواعد الرسمية.',
    controlsEn:
      'Select your virtual practice stake and press Deal to receive two cards alongside the dealer’s visible upcard. Tap Hit to draw another card, Stand to hold your current total, or utilize Double Down and Split Pairs buttons whenever favorable table rules apply.',
    proTipsAr:
      'توقّف عند مجموع 17 أو أعلى دائماً، وتجنّب سحب أوراق جديدة عند 12–16 إذا أظهر الموزع ورقة ضعيفة بين 4 و6 لأن احتمالية احتراقه مرتفعة. قسّم الآصات والثمانيات دائماً عند تطابقها لترفع فرص فوزك الرياضي طويل المدى على الطاولة.',
    proTipsEn:
      'Stand firmly on hard 17 or higher, and avoid risky hits on stiff 12–16 hands whenever the dealer shows a weak bust card between 4 and 6. Always split matching pairs of Aces and Eights to convert weak starting positions into strong dual winning opportunities.',
  },
  poker: {
    titleAr: 'بوكر تكساس هولدم',
    titleEn: "Texas Hold'em Poker",
    aboutAr:
      'اختبر قراءة الطاولة وحساب الاحتمالات في لعبة بوكر تكساس هولدم المجانية أونلاين بدون تحميل على JuzoorPlay برقائق نقاط افتراضية مجانية 100% بدون أي أموال حقيقية. تتميز اللعبة بتقييم دقيق لليد من سبع أوراق وحماية صارمة للأوراق السرية على الخادم ضد الذكاء أو الأصدقاء.',
    aboutEn:
      "Master strategic hand selection and table reading in Texas Hold'em Poker free online without download on JuzoorPlay using 100% free virtual tournament chips with no real money. Powered by an accurate 7-card evaluator with kickers and server-secured hole cards, play smart AI or online friends.",
    controlsAr:
      'راقب ورقتيك السريتين والأوراق الخمس المشتركة عبر مراحل الفلوب والترن والريفر، ثم اتخذ قرارك بالضغط على Check أو Call أو Raise لزيادة الرهان الافتراضي، أو اضغط Fold للانسحاب من الجولة وحماية رصيد نقاطك الافتراضية دون أي خسائر إضافية.',
    controlsEn:
      'Evaluate your two private hole cards alongside the community Flop, Turn, and River cards across each betting street. Tap Check, Call, Raise, or All-In with free virtual chips to apply pressure, or tap Fold immediately whenever board odds no longer justify staying in.',
    proTipsAr:
      'العب بأوراق بداية قوية خصوصاً عندما تجلس في المراكز المتأخرة حيث ترى تصرفات اللاعبين الآخرين أولاً قبل اتخاذ قرارك الحاسم. لا تتعلق بأزواج ضعيفة على طاولة مليئة بتهديدات السلسلة أو اللون الواحد، واضبط توقيت المراهنة المتوازنة لحصد الرقائق المجانية بذكاء.',
    proTipsEn:
      'Play selective starting hands—especially from late dealer positions where acting last gives huge informational edge. Do not overcommit chips holding weak pairs on scary flush or straight boards, and balance value raises with disciplined folds to keep your virtual chip stack growing steadily.',
  },
};
