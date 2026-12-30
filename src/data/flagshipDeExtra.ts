import type {CompactUnitSeed} from './flagshipTopics';

// High-depth authentic German units complementing existing handcrafted DE stages 1–15
// Covers A1-C1 milestones: Jobcenter, Doctor, Housing, Work, Banking, Negotiations, Idioms, News & C1 mastery
export const DE_EXTRA_UNITS: CompactUnitSeed[] = [
  {
    num: 16, cefr: 'A2', titleAr: 'مركز العمل (Jobcenter)', titleEn: 'Jobcenter Appointment',
    badgeAr: 'إجراءات العمل', badgeEn: 'Jobcenter Ready', accentHex: '#38BDF8',
    npcNameAr: 'موظف الجوب سنتر', npcNameEn: 'Jobcenter Advisor', avatar: '🧑‍💼',
    vocab: [
      ['der Termin', 'الموعد الرسمي', 'The appointment', 'دير تيرمين', 'Ich habe um 10 Uhr einen Termin im Jobcenter.', 'لدي موعد الساعة 10 في مركز العمل.', 'I have an appointment at 10 AM at the Jobcenter.'],
      ['der Bescheid', 'القرار الرسمي المكتوب', 'Official notice', 'دير بيشايد', 'Ich habe den Bescheid gestern per Post erhalten.', 'استلمت القرار الرسمي أمس بالبريد.', 'I received the official notice by mail yesterday.'],
      ['die Unterlagen', 'الأوراق والمستندات', 'Documents', 'دي أونترلاغن', 'Bringen Sie bitte alle Unterlagen mit.', 'أحضر جميع الأوراق معك من فضلك.', 'Please bring all documents with you.'],
      ['die Weiterbildung', 'التدريب المهني', 'Further training', 'دي فايتر بيلدونغ', 'Ich möchte eine Weiterbildung als IT-Techniker machen.', 'أرغب في تدريب مهني كفني تقنية معلومات.', 'I would like to do further training as an IT technician.'],
      ['der Antrag', 'الطلب الرسمي', 'Application form', 'دير أنتراغ', 'Wir müssen den Antrag rechtzeitig abgeben.', 'يجب تسليم الطلب في الوقت المناسب.', 'We must submit the application on time.'],
      ['die Erlaubnis', 'التصريح / الإذن', 'Permission / permit', 'دي إرلاوبنيس', 'Haben Sie eine gültige Arbeitserlaubnis?', 'هل لديك تصريح عمل ساري المفعول؟', 'Do you have a valid work permit?'],
    ],
    sentences: [
      ['Ich habe heute einen Termin beim Jobcenter', 'لدي اليوم موعد في مركز العمل', 'I have an appointment at the Jobcenter today', 'إش هابه هويته آينن تيرمين بايم جوب سنتر'],
      ['Können Sie mir bitte diesen Antrag erklären', 'هل يمكنك شرح هذا الطلب لي من فضلك؟', 'Can you please explain this application to me', 'كونن زي مير بيته ديزن أنتراغ إركليرن'],
      ['Ich schicke die fehlenden Unterlagen morgen ab', 'سأرسل المستندات الناقصة غداً', 'I will send the missing documents tomorrow', 'إش شيكه دي فيليندن أونترلاغن مورغن آب'],
    ],
  },
  {
    num: 17, cefr: 'A2', titleAr: 'البنك والتحويلات المالية', titleEn: 'Banking & Transfers',
    badgeAr: 'خبير مالي', badgeEn: 'Banking Pro', accentHex: '#38BDF8',
    npcNameAr: 'موظفة البنك', npcNameEn: 'Bank Clerk', avatar: '🏦',
    vocab: [
      ['das Girokonto', 'الحساب الجاري', 'Checking account', 'داس جيرو كونتو', 'Ich möchte ein kostenloses Girokonto eröffnen.', 'أريد فتح حساب جاري مجاني.', 'I would like to open a free checking account.'],
      ['die Überweisung', 'التحويل البنكي', 'Bank transfer', 'دي أوبر فايزونغ', 'Die Überweisung dauert ein bis zwei Werktage.', 'يستغرق التحويل يوم أو يومي عمل.', 'The transfer takes one to two business days.'],
      ['der Dauerauftrag', 'أمر الدفع الدائم', 'Standing order', 'دير داور أوفتراغ', 'Für die Miete richte ich einen Dauerauftrag ein.', 'للإيجار أُعدّ أمر دفع شهري تلقائي.', 'I am setting up a standing order for the rent.'],
      ['der Kontoauszug', 'كشف الحساب', 'Bank statement', 'دير كونتو أوستسوغ', 'Ich drucke meinen Kontoauszug am Automaten.', 'أطبع كشف حسابي من جهاز الصراف.', 'I print my bank statement at the machine.'],
      ['die Geheimzahl', 'الرقم السري (PIN)', 'PIN number', 'دي غيهايم تسال', 'Geben Sie Ihre Geheimzahl verdeckt ein.', 'أدخل رقمك السري بشكل محمي.', 'Enter your PIN discreetly.'],
      ['der Schalter', 'شباك الخدمة', 'Service counter', 'دير شالتر', 'Bitte warten Sie kurz an Schalter drei.', 'انتظر قليلاً عند الشباك رقم ثلاثة.', 'Please wait briefly at counter three.'],
    ],
    sentences: [
      ['Ich möchte heute ein neues Girokonto eröffnen', 'أريد فتح حساب جاري جديد اليوم', 'I would like to open a new checking account today', 'إش موشته هويته آين نويس جيرو كونتو إر أوفنن'],
      ['Wann kommt das Geld auf meinem Konto an', 'متى يصل المال إلى حسابي؟', 'When does the money arrive in my account', 'فان كومت داس غيلد أوف ماينم كونتو آن'],
      ['Ich habe meine Bankkarte leider verloren', 'للأسف أضعت بطاقتي البنكية', 'Unfortunately I lost my bank card', 'إش هابه ماينه بانك كارته لايدر فيرلورن'],
    ],
  },
  {
    num: 18, cefr: 'A2', titleAr: 'عقد العمل والحقوق', titleEn: 'Work Contracts & Rights',
    badgeAr: 'واعي بحقوقك', badgeEn: 'Rights Aware', accentHex: '#0EA5E9',
    npcNameAr: 'مسؤول الموارد البشرية', npcNameEn: 'HR Officer', avatar: '📋',
    vocab: [
      ['der Arbeitsvertrag', 'عقد العمل', 'Employment contract', 'دير أربايتس فيرتراغ', 'Lesen Sie den Arbeitsvertrag genau durch.', 'اقرأ عقد العمل بدقة.', 'Read the employment contract carefully.'],
      ['die Probezeit', 'فترة التجربة', 'Probation period', 'دي بروبه تسايت', 'Die Probezeit beträgt sechs Monate.', 'فترة التجربة تستمر ستة أشهر.', 'The probation period is six months.'],
      ['die Kündigungsfrist', 'مهلة الإشعار قبل الإنهاء', 'Notice period', 'دي كونديغونغس فريست', 'Die Kündigungsfrist liegt bei vier Wochen.', 'مهلة الإشعار أربعة أسابيع.', 'The notice period is four weeks.'],
      ['das Bruttogehalt', 'الراتب الإجمالي', 'Gross salary', 'داس بروتو غيهالت', 'Vom Bruttogehalt werden Steuern abgezogen.', 'تُخصم الضرائب من الراتب الإجمالي.', 'Taxes are deducted from the gross salary.'],
      ['der Urlaubsanspruch', 'استحقاق الإجازة', 'Vacation entitlement', 'دير أورلاوبس أنشبروخ', 'Sie haben 28 Tage Urlaubsanspruch pro Jahr.', 'لديك 28 يوم إجازة سنوياً.', 'You have 28 days of annual leave.'],
      ['die Überstunden', 'ساعات العمل الإضافية', 'Overtime hours', 'دي أوبر شتوندن', 'Überstunden werden entweder bezahlt oder ausgeglichen.', 'الساعات الإضافية تُدفع أو تُعوّض بإجازة.', 'Overtime is either paid or compensated.'],
    ],
    sentences: [
      ['Wie lange dauert die Probezeit in dieser Firma', 'كم تستغرق فترة التجربة في هذه الشركة؟', 'How long is the probation period in this company', 'في لانغه داورت دي بروبه تسايت'],
      ['Wann wird mein Gehalt jeden Monat überwiesen', 'متى يُحوّل راتبي كل شهر؟', 'When is my salary transferred each month', 'فان فيرد ماين غيهالت ييدن مونات'],
      ['Ich möchte nächste Woche drei Tage Urlaub nehmen', 'أريد أخذ ثلاثة أيام إجازة الأسبوع القادم', 'I would like to take three days off next week', 'إش موشته نيكسته فوخه دراي تاغه أورلاوب'],
    ],
  },
  {
    num: 19, cefr: 'A2', titleAr: 'البريد والمراسلات الرسمية', titleEn: 'Post Office & Formal Mail',
    badgeAr: 'منظم ودقيق', badgeEn: 'Mail Master', accentHex: '#0284C7',
    npcNameAr: 'موظف البريد', npcNameEn: 'Postal Clerk', avatar: '📮',
    vocab: [
      ['das Einschreiben', 'رسالة مسجلة بعلم وصول', 'Registered mail', 'داس آين شرايبن', 'Senden Sie den Brief besser per Einschreiben.', 'أفضل إرسال الرسالة كمسجلة.', 'Better send the letter by registered mail.'],
      ['das Paket', 'الطرد البريدي', 'Parcel / package', 'داس باكيت', 'Ich möchte dieses Paket nach Österreich schicken.', 'أرغب بإرسال هذا الطرد إلى النمسا.', 'I would like to send this parcel to Austria.'],
      ['die Briefmarke', 'الطابع البريدي', 'Postage stamp', 'دي بريف ماركه', 'Ich brauche eine Briefmarke für einen Standardbrief.', 'أحتاج طابعاً لرسالة عادية.', 'I need a stamp for a standard letter.'],
      ['der Absender', 'المُرسِل', 'Sender', 'دير آب زيندر', 'Vergessen Sie nicht den Absender oben links.', 'لا تنسَ كتابة اسم المُرسِل أعلى اليسار.', 'Do not forget the sender at the top left.'],
      ['der Empfänger', 'المُستلِم', 'Recipient', 'دير إمب فينغر', 'Prüfen Sie die Postleitzahl des Empfängers.', 'تحقق من الرمز البريدي للمُستلِم.', 'Check the recipient’s postal code.'],
      ['die Quittung', 'إيصال الدفع', 'Receipt', 'دي كفيتونغ', 'Behalten Sie die Quittung als Nachweis.', 'احتفظ بالإيصال كإثبات.', 'Keep the receipt as proof.'],
    ],
    sentences: [
      ['Ich möchte diesen Brief als Einschreiben versenden', 'أريد إرسال هذه الرسالة بالبريد المسجل', 'I would like to send this letter by registered mail', 'إش موشته ديزن بريف آلس آين شرايبن'],
      ['Wie viel kostet das Porto für dieses Paket', 'كم تكلفة الشحن لهذا الطرد؟', 'How much is the postage for this package', 'في فيل كوستت داس بورتو'],
      ['Darf ich bitte eine Quittung haben', 'هل يمكنني الحصول على إيصال من فضلك؟', 'May I please have a receipt', 'دارف إش بيته آينه كفيتونغ هابن'],
    ],
  },
  {
    num: 20, cefr: 'A2', titleAr: 'الصيدلية والتأمين الصحي', titleEn: 'Pharmacy & Health Insurance',
    badgeAr: 'صحة ووعي', badgeEn: 'Health Smart', accentHex: '#06B6D4',
    npcNameAr: 'الصيدلانية', npcNameEn: 'Pharmacist', avatar: '💊',
    vocab: [
      ['die Krankenkasse', 'شركة التأمين الصحي', 'Health insurer', 'دي كرانكن كاسه', 'Bitte legen Sie die Karte der Krankenkasse vor.', 'يرجى إبراز بطاقة التأمين الصحي.', 'Please show your health insurance card.'],
      ['das Medikament', 'الدواء', 'Medication', 'داس ميديكامينت', 'Nehmen Sie das Medikament nach dem Essen ein.', 'تناول الدواء بعد الطعام.', 'Take the medication after eating.'],
      ['die Nebenwirkung', 'الأثر الجانبي', 'Side effect', 'دي نيبن فيركونغ', 'Hat dieses Mittel starke Nebenwirkungen?', 'هل لهذا الدواء آثار جانبية قوية؟', 'Does this medicine have strong side effects?'],
      ['die Zuzahlung', 'المبلغ الإضافي المدفوع', 'Co-payment', 'دي تسو تسالونغ', 'Die Zuzahlung beträgt fünf Euro.', 'المبلغ الإضافي خمسة يورو.', 'The co-payment is five euros.'],
      ['der Verband', 'الضمادة', 'Bandage', 'دير فيرباند', 'Wechseln Sie den Verband jeden Abend.', 'غيّر الضمادة كل مساء.', 'Change the bandage every evening.'],
      ['die Dosierung', 'الجرعة', 'Dosage', 'دي دوزيرونغ', 'Die genaue Dosierung steht auf der Packung.', 'الجرعة الدقيقة مكتوبة على العبوة.', 'The exact dosage is on the box.'],
    ],
    sentences: [
      ['Ich habe ein Rezept von meinem Hausarzt', 'لدي وصفة طبية من طبيبي العام', 'I have a prescription from my family doctor', 'إش هابه آين ريتسيبت فون ماينم هاوس آرتست'],
      ['Wie oft muss ich diese Tabletten nehmen', 'كم مرة يجب أن أتناول هذه الأقراص؟', 'How often should I take these tablets', 'في أوفت موس إش ديزه تابليتن نيمن'],
      ['Ist dieses Medikament auch ohne Rezept erhältlich', 'هل هذا الدواء متوفر بدون وصفة؟', 'Is this medicine available without a prescription', 'إست ديزيس ميديكامينت أونه ريتسيبت'],
    ],
  },
  // B2 Professional Negotiations, News, Idioms (Representative flagship set)
  {
    num: 31, cefr: 'B2', titleAr: 'التفاوض المهني والعقود', titleEn: 'Professional Negotiations',
    badgeAr: 'مفاوض محترف', badgeEn: 'Negotiator', accentHex: '#8B5CF6',
    npcNameAr: 'مدير الشراكات', npcNameEn: 'Partnerships Director', avatar: '🤝',
    vocab: [
      ['der Kompromiss', 'الحل الوسط', 'Compromise', 'دير كومبروميس', 'Beide Seiten fanden einen fairen Kompromiss.', 'توصل الطرفان إلى حل وسط عادل.', 'Both sides reached a fair compromise.'],
      ['die Bedingung', 'الشرط / البند', 'Condition / term', 'دي بيدينغونغ', 'Unter dieser Bedingung stimmen wir zu.', 'بموجب هذا الشرط نوافق.', 'Under this condition we agree.'],
      ['die Frist', 'المهلة النهائية', 'Deadline', 'دي فريست', 'Können wir die Frist um eine Woche verlängern?', 'هل يمكن تمديد المهلة أسبوعاً واحداً؟', 'Can we extend the deadline by one week?'],
      ['das Angebot', 'العرض التجاري', 'Proposal / offer', 'داس أنغيبوت', 'Ihr Angebot entspricht unserem Budget.', 'عرضكم يتناسب مع ميزانيتنا.', 'Your proposal matches our budget.'],
      ['die Einigung', 'الاتفاق النهائي', 'Agreement', 'دي آينيغونغ', 'Nach langen Gesprächen gab es eine Einigung.', 'بعد محادثات طويلة تم التوصل لاتفاق.', 'After long talks an agreement was reached.'],
      ['der Vorteil', 'الميزة / الفائدة', 'Advantage', 'دير فورتايل', 'Diese Lösung bringt langfristige Vorteile.', 'هذا الحل يقدم فوائد طويلة الأمد.', 'This solution brings long-term advantages.'],
    ],
    sentences: [
      ['Wir sind bereit einen fairen Kompromiss zu finden', 'نحن مستعدون لإيجاد حل وسط عادل', 'We are ready to find a fair compromise', 'فير زيند بيرايت آينن فيرن كومبروميس'],
      ['Unter welchen Bedingungen wäre eine Zusammenarbeit möglich', 'تحت أي شروط يكون التعاون ممكناً؟', 'Under which conditions is cooperation possible', 'أونتر فيلشن بيدينغونغن'],
      ['Lassen Sie uns die wichtigsten Punkte schriftlich festhalten', 'دعنا نوثق النقاط الأساسية كتابياً', 'Let us put the key points in writing', 'لاسن زي أونس دي فيشتيغستن بونكته'],
    ],
  },
  {
    num: 35, cefr: 'B2', titleAr: 'الأخبار والتحليل الإعلامي', titleEn: 'News & Media Analysis',
    badgeAr: 'محلل إعلامي', badgeEn: 'Media Analyst', accentHex: '#7C3AED',
    npcNameAr: 'المذيعة', npcNameEn: 'News Anchor', avatar: '📰',
    vocab: [
      ['die Schlagzeile', 'العنوان الرئيسي', 'Headline', 'دي شلاغ تسايله', 'Diese Nachricht machte weltweit Schlagzeilen.', 'تصدر هذا الخبر العناوين عالمياً.', 'This news made headlines worldwide.'],
      ['die Quelle', 'المصدر الإخباري', 'Source', 'دي كفيله', 'Prüfen Sie stets die Glaubwürdigkeit der Quelle.', 'تحقق دائماً من مصداقية المصدر.', 'Always verify the credibility of the source.'],
      ['die Stellungnahme', 'البيان الرسمي', 'Official statement', 'دي شتيلونغ نامه', 'Das Ministerium veröffentlichte eine Stellungnahme.', 'أصدرت الوزارة بياناً رسمياً.', 'The ministry issued an official statement.'],
      ['die Entwicklung', 'التطور', 'Development', 'دي إنتفيكلونغ', 'Wir verfolgen die aktuelle Entwicklung genau.', 'نتابع التطورات الحالية بدقة.', 'We are closely following the current development.'],
      ['die Auswirkung', 'التأثير / الأثر', 'Impact', 'دي أوس فيركونغ', 'Welche Auswirkungen hat das neue Gesetz?', 'ما هي تأثيرات القانون الجديد؟', 'What impact does the new law have?'],
      ['der Bericht', 'التقرير الصحفي', 'Report', 'دير بيريشت', 'Der Bericht liefert klare Daten und Fakten.', 'يقدم التقرير بيانات وحقائق واضحة.', 'The report delivers clear data and facts.'],
    ],
    sentences: [
      ['Laut aktuellen Berichten steigt die Nachfrage deutlich', 'وفقاً للتقارير الحالية يرتفع الطلب بشكل واضح', 'According to current reports demand is rising sharply', 'لاوت أكتويلن بيريشتن'],
      ['Einerseits bietet das Chancen andererseits auch Risiken', 'من جهة يوفر فرصاً ومن جهة أخرى مخاطر', 'On one hand it offers chances on the other risks', 'آينر زايتس بيتت داس شانسن'],
      ['Wir sollten verschiedene Quellen miteinander vergleichen', 'ينبغي أن نقارن مصادر مختلفة ببعضها', 'We should compare different sources with each other', 'فير زولتن فيرشيدنه كفيلن'],
    ],
  },
  {
    num: 39, cefr: 'B2', titleAr: 'الأمثال والتعابير الألمانية', titleEn: 'German Idioms & Expressions',
    badgeAr: 'بليغ وأصيل', badgeEn: 'Idiom Master', accentHex: '#A855F7',
    npcNameAr: 'أستاذة اللغة', npcNameEn: 'Language Coach', avatar: '💬',
    vocab: [
      ['die Daumen drücken', 'تمني التوفيق', 'Keep fingers crossed', 'دي داومن دروكن', 'Ich drücke dir fest die Daumen!', 'أتمنى لك كل التوفيق!', 'I am keeping my fingers crossed for you!'],
      ['den Nagel auf den Kopf treffen', 'إصابة كبد الحقيقة', 'Hit the nail on the head', 'دين ناغل أوف دين كوبف تريفن', 'Mit dieser Analyse triffst du den Nagel auf den Kopf.', 'بهذا التحليل أصبت الهدف تماماً.', 'With that analysis you hit the nail on the head.'],
      ['das Eis brechen', 'كسر الجليد', 'Break the ice', 'داس آيس بريشن', 'Ein freundlicher Witz kann das Eis brechen.', 'مزحة لطيفة قادرة على كسر الجليد.', 'A friendly joke can break the ice.'],
      ['auf dem Laufenden bleiben', 'البقاء على اطلاع', 'Stay up to date', 'أوف ديم لاوفندن بلايبن', 'Halten Sie mich bitte auf dem Laufenden.', 'أبقني على اطلاع من فضلك.', 'Please keep me updated.'],
      ['die Geduld verlieren', 'فقدان الصبر', 'Lose patience', 'دي غيدولد فيرليرن', 'Trotz Verzögerung sollten wir nicht die Geduld verlieren.', 'رغم التأخير يجب ألا نفقد صبرنا.', 'Despite delays we should not lose patience.'],
      ['Schritt für Schritt', 'خطوة بخطوة', 'Step by step', 'شريت فور شريت', 'Wir erreichen das Ziel Schritt für Schritt.', 'نصل للهدف خطوة بخطوة.', 'We reach the goal step by step.'],
    ],
    sentences: [
      ['Vielen Dank ich drücke Ihnen ebenfalls die Daumen', 'شكراً جزيلاً وأنا أيضاً أتمنى لك التوفيق', 'Thank you I keep my fingers crossed for you too', 'فيلن دانك إش دروكه إينن دي داومن'],
      ['Bitte halten Sie mich über den Stand auf dem Laufenden', 'أبقني على اطلاع بآخر المستجدات من فضلك', 'Please keep me informed about the status', 'هالتن زي ميش أوف ديم لاوفندن'],
      ['Mit diesem Vorschlag treffen Sie den Nagel auf den Kopf', 'بهذا الاقتراح أصبت كبد الحقيقة', 'With this proposal you hit the nail on the head', 'تريفن زي دين ناغل أوف دين كوبف'],
    ],
  },
];
