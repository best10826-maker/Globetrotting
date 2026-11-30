const egyptMonuments = 'https://egymonuments.gov.eg/';
const egyptPeriods = {
  pyramids: 'https://whc.unesco.org/en/list/86/',
  cairo: 'https://whc.unesco.org/en/list/89/',
  nubia: 'https://whc.unesco.org/en/list/88/',
  thebes: 'https://whc.unesco.org/en/list/87/'
};

// Calendar dates and admission rules are kept separate from the historical record.
const egyptGuide = {
  giza: {
    title: '吉薩金字塔群', english: 'Giza Plateau', region: '吉薩', era: '古王國 · 第四王朝',
    point: [29.9792, 31.1342], shape: 'pyramid', match: /吉薩金字塔|Giza Pyramids/i,
    history: '胡夫、卡夫拉、孟卡拉的金字塔是三座不同王室墓葬建築群的核心。每一組還包括祭祀廟、河谷神廟和連接它們的長堤。',
    look: '先認出仍留著白色外覆石的卡夫拉金字塔頂部。再往坡下看，想像從河谷神廟一路上行的儀式動線。',
    visit: '戶外步行曝曬多。先決定要看全景還是進內部墓室，再留足轉到大埃及博物館的時間。',
    sources: [['埃及文物部 · 吉薩高原', egyptMonuments + 'archaeological-sites/giza-plateau/'], ['UNESCO · 孟菲斯墓地', egyptPeriods.pyramids]]
  },
  sphinx: {
    title: '人面獅身像', english: 'Great Sphinx of Giza', region: '吉薩', era: '古王國 · 第四王朝',
    point: [29.9753, 31.1376], shape: 'sphinx', match: /人面獅身|Great Sphinx/i,
    history: '獅身像由原地岩盤雕成。鄰近的卡夫拉河谷神廟、長堤與雕像風格，是考古學者把它歸於卡夫拉時期的依據。',
    look: '站在側面，看獅身與下方岩層如何相接，再找前爪之間所立的夢碑位置。夢碑是新王國時期留下的較晚紀錄。',
    visit: '適合與吉薩同一時段走。普通參觀以周邊觀賞為主，別把進到前爪區當成標準行程。',
    sources: [['埃及文物部 · 人面獅身像', egyptMonuments + 'monuments/the-great-sphinx/']]
  },
  gem: {
    title: '大埃及博物館', english: 'Grand Egyptian Museum', region: '吉薩', era: '現代博物館 · 古埃及藏品',
    point: [29.9958, 31.1186], shape: 'museum', match: /大埃及博物館|Grand Egyptian Museum|\bGEM\b/i,
    history: '館區在吉薩高原旁。館方把圖坦卡門展廳、主展廳、大階梯與胡夫船博物館列為不同的參觀區域。',
    look: '先在大階梯按時代看王權雕塑，再進圖坦卡門展區對照器物的出土脈絡。想連上同日的吉薩行程，可以優先看胡夫船。',
    visit: '室內可作為炎熱時段選擇。展區開放和票種以官方訊息為準。解放廣場的埃及博物館是另一個館址。',
    sources: [['大埃及博物館 · 官方參觀資訊', 'https://tickets.gem.eg/rvmp']]
  },
  citadel: {
    title: '薩拉丁城堡與穆罕默德．阿里清真寺', english: 'Cairo Citadel and Muhammad Ali Mosque', region: '開羅', era: '12 世紀起的城堡 · 19 世紀清真寺',
    point: [30.0295, 31.2614], shape: 'mosque', match: /薩拉丁城堡|阿里清真寺|Cairo Citadel/i,
    history: '薩拉丁在 1176 年啟建城堡，後來多次增建。今日最醒目的穆罕默德．阿里清真寺則是十九世紀的奧斯曼風格建築。',
    look: '在同一個高處先看石造防禦工事，再看清真寺圓頂和雙宣禮塔。兩組輪廓相隔數百年。',
    visit: '留意清真寺的開放與服裝要求。當晚搭臥鋪火車的話，把去車站的時間獨立保留。',
    sources: [['埃及文物部 · 開羅城堡', egyptMonuments + 'en/archaeological-sites/cairo-citadel/'], ['埃及文物部 · 穆罕默德．阿里清真寺', egyptMonuments + 'en/monuments/muhammad-ali-mosque']]
  },
  khan: {
    title: '哈利利市集', english: 'Khan el-Khalili', region: '開羅', era: '歷史開羅 · 活態市集',
    point: [30.0477, 31.2623], shape: 'street', match: /哈利利|Khan el-Khalili/i,
    history: '市集位在歷史開羅的商業街區，和鄰近清真寺、公共飲水設施與商業建築，構成同一片持續有人生活的城區。',
    look: '別只看商品。留意街巷尺度、馬路上方的突出窗台，以及從市集接往穆伊茲街時，店面和宗教建築如何相鄰。',
    visit: '跟旅伴先約固定集合點。想看建築多於購物，可改沿穆伊茲街走一小段。',
    sources: [['UNESCO · 歷史開羅', egyptPeriods.cairo], ['埃及文物部 · 穆伊茲街', egyptMonuments + 'archaeological-sites/al-muizz-street/']]
  },
  philae: {
    title: '菲萊神廟', english: 'Philae Temple, Agilkia Island', region: '亞斯文', era: '托勒密王朝至羅馬時期',
    point: [24.0255, 32.8842], shape: 'temple', match: /菲萊|Philae/i,
    history: '主要神廟敬奉伊西斯。亞斯文高壩改變水位後，建築在國際救援下搬到阿吉勒基亞島，今日看到的島並非原址。',
    look: '從水上讀入口塔門、柱廊和圖拉真亭的位置。現場若看到搬遷說明，試著把新島的動線和舊址照片對照。',
    visit: '把碼頭和登島接駁分開看。停航時可改到市區的努比亞博物館。',
    sources: [['埃及文物部 · 菲萊', egyptMonuments + 'en/archaeological-sites/philae/'], ['UNESCO · 努比亞古蹟群', egyptPeriods.nubia]]
  },
  felucca: {
    title: '尼羅河三角風帆', english: 'Aswan Felucca', region: '亞斯文', era: '現地體驗 · 尼羅河航行',
    point: [24.0889, 32.8998], shape: 'sail', match: /三角風帆|Felucca/i,
    history: '三角風帆是現代仍可體驗的河上航行方式。亞斯文河段的島嶼與岸線，也讓人理解古蹟、城市與水路的空間關係。',
    look: '注意帆隨風向而改變角度，也看東岸城市、河中島和西側沙漠的交界。這是看地景的好時機。',
    visit: '是否出航視現場風況及船家安排。可選岸上博物館作為備案。',
    sources: [['UNESCO · 亞斯文河段的努比亞古蹟', egyptPeriods.nubia]]
  },
  'abu-simbel': {
    title: '阿布辛貝神廟', english: 'Abu Simbel Temples', region: '努比亞', era: '新王國 · 拉美西斯二世',
    point: [22.3372, 31.6258], shape: 'rock-temple', match: /阿布辛貝神廟|Abu Simbel Temples/i,
    history: '拉美西斯二世建造兩座岩窟神廟。大殿立面以四尊巨像突出王權；小殿獻給哈索爾與王后奈費爾塔莉。二十世紀為避高壩蓄水，神廟切割搬遷後重組。',
    look: '先比較大小兩殿立面：小殿立面的王后像與國王像高度相近。再找神廟背後的人工山體，連回現代搬遷工程。',
    visit: '距亞斯文較遠。若取消長途車，先通知包車方，再保留當日遊輪報到。',
    sources: [['埃及文物部 · 阿布辛貝', egyptMonuments + 'en/archaeological-sites/abu-simbel/'], ['UNESCO · 努比亞古蹟群', egyptPeriods.nubia]]
  },
  'kom-ombo': {
    title: '康孟坡雙神殿', english: 'Temple of Kom Ombo', region: '尼羅河遊輪', era: '托勒密王朝至羅馬時期',
    point: [24.4522, 32.9282], shape: 'temple', match: /康孟坡|Kom Ombo/i,
    history: '神廟同時敬奉鱷魚神索貝克和老荷魯斯。現存主體建於希臘羅馬時期，配置上保留兩組平行軸線。',
    look: '在入口找成對門道，再對照兩組庭院和祭祀空間的關係。若時間足夠，附近的鱷魚博物館可補充動物木乃伊背景。',
    visit: '受當天靠岸時間影響。時間短就優先看雙軸線，再決定是否加看博物館。',
    sources: [['埃及文物部 · 康孟坡', egyptMonuments + 'monuments/kom-ombo-temple'], ['埃及文物部 · 鱷魚博物館', egyptMonuments + 'en/museums/crocodile-museum/']]
  },
  edfu: {
    title: '艾德芙荷魯斯神廟', english: 'Temple of Edfu', region: '尼羅河遊輪', era: '托勒密王朝',
    point: [24.9778, 32.8732], shape: 'temple', match: /艾德芙|Edfu/i,
    history: '這座供奉荷魯斯的神廟建於托勒密時期。泥土和後來的聚落殘層曾覆蓋建築，也讓不少石構和裝飾保存下來。',
    look: '從高大的雙塔門穿到露天庭院，再往較暗的神殿內部走，感受空間的明暗變化。留意門前的隼像。',
    visit: '請先確認碼頭到神廟接駁與回船時間。若遊輪停靠點改動，以船方公告為準。',
    sources: [['埃及文物部 · 艾德芙', egyptMonuments + 'en/monuments/temple-of-edfu/']]
  },
  karnak: {
    title: '卡納克神廟群', english: 'Karnak Temple Complex', region: '盧克索東岸', era: '底比斯宗教中心 · 多朝增建',
    point: [25.7188, 32.6573], shape: 'temple', match: /卡納克|Karnak/i,
    history: '卡納克由多座廟宇組成。阿蒙大神廟的大柱廳有 134 根柱，主要建造裝飾與塞提一世和拉美西斯二世相關。附近也能看到哈特謝普蘇特的方尖碑。',
    look: '先辨認中央較高的柱列，理解高窗如何採光。再比對方尖碑與山形塔門的輪廓。',
    visit: '遺址範圍大，建議先鎖定大柱廳和方尖碑。想在室內慢看文物，可選盧克索博物館。',
    sources: [['埃及文物部 · 卡納克', egyptMonuments + 'archaeological-sites/karnak'], ['UNESCO · 古底比斯', egyptPeriods.thebes]]
  },
  luxor: {
    title: '盧克索神廟', english: 'Luxor Temple', region: '盧克索東岸', era: '新王國 · 奧佩特祭典',
    point: [25.6995, 32.6391], shape: 'temple', match: /盧克索神廟|Luxor Temple/i,
    history: '盧克索神廟是奧佩特節的重要目的地。底比斯神祇的神像由卡納克出發前來，兩地由儀式路線相連。',
    look: '對照入口的拉美西斯二世巨像、方尖碑與通往卡納克的方向。神廟區也保留了不同年代使用的痕跡。',
    visit: '白天好辨認細部，傍晚更易讀輪廓。夜間開放以當天官方資訊為準。',
    sources: [['埃及文物部 · 盧克索神廟', egyptMonuments + 'en/monuments/luxor-temple']]
  },
  balloon: {
    title: '盧克索西岸熱氣球', english: 'Hot air balloons over Luxor', region: '盧克索西岸', era: '現地體驗 · 底比斯地景',
    point: [25.7369, 32.6075], shape: 'balloon', match: /熱氣球|hot air balloon/i,
    history: '熱氣球可以從空中讀出底比斯東岸神廟、尼羅河與西岸墓地之間的地理關係。飛越範圍取決於當天航線。',
    look: '先找尼羅河與灌溉綠帶，再辨認西岸沙漠與石灰岩山崖。能否看見個別古蹟由航線決定。',
    visit: '起飛由業者與當地主管機關按天候決定。若取消，可先去西岸的門農巨像，或調整入谷次序。',
    sources: [['UNESCO · 古底比斯地景', egyptPeriods.thebes]]
  },
  kings: {
    title: '帝王谷', english: 'Valley of the Kings', region: '盧克索西岸', era: '新王國 · 第十八至二十王朝',
    point: [25.7402, 32.6014], shape: 'cliff', match: /帝王谷|Valley of the Kings/i,
    history: '新王國王室在尼羅河西岸的山谷中開鑿墓室，各有不同的平面、尺度與葬祭文字。圖坦卡門墓的編號是 KV62，1922 年開始發掘。卡特團隊留下墓室平面圖與文物卡，可和大埃及博物館的展品對照，了解器物原先放在哪一室。',
    look: '留意墓道由入口向山體深入的方向。把不同墓室的天頂星象、壁畫色彩或葬祭文字作比較。',
    visit: '墓室開放輪替，部分另售票。先確認當天開放名單，再決定優先看的墓。',
    sources: [['埃及文物部 · 帝王谷', egyptMonuments + 'en/archaeological-sites/valley-of-the-kings'], ['UNESCO · 古底比斯墓地', egyptPeriods.thebes], ['牛津大學格里菲斯研究所 · KV62 發掘圖', 'https://www.griffith.ox.ac.uk/gri/4cartmap.html']]
  },
  hatshepsut: {
    title: '哈特謝普蘇特女王神廟', english: 'Mortuary Temple of Hatshepsut', region: '盧克索西岸', era: '新王國 · 第十八王朝',
    point: [25.7383, 32.6065], shape: 'terrace', match: /哈特謝普蘇特|女王神廟|Hatshepsut/i,
    history: '女法老哈特謝普蘇特將祭祀廟建在代爾巴哈里崖壁前。層層平台與柱廊順著山體展開，浮雕記錄她的王權主張和前往彭特的遠征。',
    look: '沿中軸坡道往上看平台如何和山壁對齊。到柱廊後找船隊、樹木和貿易物品的浮雕。',
    visit: '與帝王谷位於同一側，但各有入口。把交通和步行時間一併算進去。',
    sources: [['埃及文物部 · 哈特謝普蘇特神廟', egyptMonuments + 'monuments/hatshepsut-temple/'], ['UNESCO · 古底比斯', egyptPeriods.thebes]]
  },
  saqqara: {
    title: '薩卡拉階梯金字塔', english: 'Step Pyramid of Djoser, Saqqara', region: '吉薩南方', era: '古王國 · 第三王朝',
    point: [29.8713,31.2165], shape: 'pyramid', match: /薩卡拉|階梯金字塔|Saqqara|Djoser/i,
    history: '左塞爾的階梯金字塔和周圍院落是早期大型石造王室建築。它的階梯外觀與較晚的吉薩平滑斜面，能直觀比較金字塔形制的發展。',
    look: '先看階梯層數與圍牆軸線，再找入口柱廊。這裡不只是一座墓，周圍也有儀式空間。',
    visit: '比吉薩離市區更遠，適合用一整個半天替換，臨時加塞前先確認交通與開放。',
    sources: [['埃及文物部 · 左塞爾階梯金字塔', egyptMonuments + 'news/a-virtual-tour-through-the-step-pyramid-complex-of-djoser/']]
  },
  muizz: {
    title: '穆伊茲街', english: 'Al-Mu’izz Street', region: '開羅', era: '法蒂瑪王朝至近代',
    point: [30.0501,31.2615], shape: 'street', match: /穆伊茲|Al.Mu.izz/i,
    history: '這條穿越古城的街道，把不同時期的清真寺、學校、宮殿與公共設施串在一起。沿街可以連續觀察十至十九世紀的建築。',
    look: '從卡拉溫建築群附近找馬木路克時期的石材拼色，並對照市集街段與紀念建築街段的差別。',
    visit: '可從哈利利市集步行串接。選定一段散步即可，也能視時間折返。',
    sources: [['埃及文物部 · 穆伊茲街', egyptMonuments + 'archaeological-sites/al-muizz-street/'], ['UNESCO · 歷史開羅', egyptPeriods.cairo]]
  },
  nubian: {
    title: '努比亞博物館', english: 'Nubian Museum, Aswan', region: '亞斯文', era: '跨時期 · 努比亞文化',
    point: [24.0811,32.8895], shape: 'museum', match: /努比亞博物館|Nubian Museum/i,
    history: '博物館在 1997 年開館，承接高壩工程後的國際努比亞古蹟救援工作。館舍以當地砂岩與粉紅花崗岩為外牆材料，園區也重建了一座努比亞住宅，讓觀眾從文物回到居民日常。',
    look: '優先找淹沒前地景或搬遷資料，再對照不同時代的器物。它補上只參觀神廟會忽略的居民生活。',
    visit: '適合接駁船停航、風太大或想改室內時採用。',
    sources: [['埃及文物部 · 努比亞博物館', egyptMonuments + 'en/museums/nubia-museum']]
  },
  obelisk: {
    title: '未完成方尖碑', english: 'Unfinished Obelisk, Aswan', region: '亞斯文', era: '新王國 · 亞斯文花崗岩採石場',
    point: [24.0778,32.8949], shape: 'obelisk', match: /未完成方尖碑|Unfinished Obelisk/i,
    history: '這根未與花崗岩基岩分離的方尖碑可能受哈特謝普蘇特委託。石體裂隙使工作中止，也留下採石程序的線索。',
    look: '沿長邊找採石坑槽、岩體裂痕與尚未切離底部。和卡納克立起的方尖碑對照，同一類石作會更容易理解。',
    visit: '是亞斯文市區的短程戶外備案，仍需考量曝曬和步行。',
    sources: [['埃及文物部 · 未完成方尖碑', egyptMonuments + 'en/monuments/the-unfinished-obelisk/']]
  },
  'luxor-museum': {
    title: '盧克索博物館', english: 'Luxor Museum', region: '盧克索東岸', era: '現代博物館 · 底比斯出土地文物',
    point: [25.7078,32.6448], shape: 'museum', match: /盧克索博物館|Luxor Museum/i,
    history: '東岸館藏提供了另一種理解底比斯的方法：在神廟與墓地的大尺度建築之外，可以近距離看雕塑與小型器物。',
    look: '現場先看標牌所列的出土地與年代，再回想卡納克、盧克索神廟或西岸墓地在地圖上的位置。',
    visit: '適合縮短大型戶外遺址或改為室內。不同館舍營業時間各自核對。',
    sources: [['埃及文物部 · 盧克索博物館館藏', egyptMonuments + 'en/news/luxor-museum-is-a-spectacular-museum-that-includes-a-variety-of-rare-artifacts-discovered-in-luxor/'], ['UNESCO · 古底比斯', egyptPeriods.thebes]]
  },
  'medinet-habu': {
    title: '梅迪內特哈布神廟', english: 'Medinet Habu, Luxor', region: '盧克索西岸', era: '新王國 · 拉美西斯三世',
    point: [25.7195,32.6007], shape: 'temple', match: /梅迪內特哈布|Medinet Habu/i,
    history: '拉美西斯三世的祭祀神廟以大幅浮雕聞名。園區也有一座始於第十八王朝的阿蒙神廟。芝加哥大學的銘文調查同時用照片和描圖記錄柱面與門楣，可看出圖特摩斯三世時期的圖像如何被後世改動。',
    look: '先看塔門輪廓與牆面大幅浮雕，再到內側找仍可見的顏色。就近比較王室獻祭與官方敘事如何表現。',
    visit: '可替換西岸一處神廟行程。和女王神廟或帝王谷分開抓交通、停留時間。',
    sources: [['埃及文物部 · 梅迪內特哈布', egyptMonuments + 'monuments/the-temple-of-medinet-habu/'], ['芝加哥大學 · 阿蒙神廟銘文調查', 'https://isac.uchicago.edu/research/publications/ISACP/isacp1']]
  },
  tahrir: {
    title: '解放廣場埃及博物館', english: 'The Egyptian Museum, Tahrir Square', region: '開羅', era: '近代博物館 · 古埃及藏品',
    point: [30.0478,31.2336], shape: 'museum', match: /解放廣場埃及博物館|Tahrir Square Museum/i,
    history: '解放廣場的埃及博物館是開羅市中心的歷史館舍。館藏和吉薩的大埃及博物館分屬兩個館區，展示品應以各館資訊為準。',
    look: '挑一個時代讀出土標籤，例如早期國家形成或中王國器物，避免把時間都花在找已移展的藏品。',
    visit: '適合第九天回開羅後改成室內。導航請用 Tahrir，與吉薩 GEM 區分。',
    sources: [['埃及文物部 · 解放廣場埃及博物館', egyptMonuments + 'subportals-group/the-egyptian-museum/the-egyptian-museum-visit/']]
  },
  memnon: {
    title: '門農巨像', english: 'Colossi of Memnon', region: '盧克索西岸', era: '新王國 · 阿蒙霍特普三世',
    point: [25.7206,32.6104], shape: 'statues', match: /門農巨像|Colossi of Memnon/i,
    history: '兩尊坐像原本守在阿蒙霍特普三世祭祀廟入口。今日孤立的巨像，也是辨識原有大型神廟範圍的地標。',
    look: '先看兩尊像的距離和面向，再把視線延伸到後方原神廟所在的平地，理解單座巨像在空間中的原始用途。',
    visit: '適合當西岸行程之間的短停點，或在熱氣球取消後先看地面地景。',
    sources: [['埃及文物部 · 底比斯墓地', egyptMonuments + 'en/world-heritage/ancient-thebes-and-its-necropolis'], ['UNESCO · 古底比斯', egyptPeriods.thebes]]
  }
};

const egyptDayStory = {
  1: '抵達開羅，保留接機、入住與休息時間。',
  2: '從吉薩原址走進博物館，把王室墓葬建築和出土文物連起來。',
  3: '進入歷史開羅。從軍事堡壘到市集，最後保留夜臥火車的進站時間。',
  4: '從亞斯文認識努比亞。把水上菲萊、河岸地景與搬遷歷史連起來。',
  5: '南下看岩窟神廟與現代救援工程，下午回亞斯文登船。',
  6: '從同時奉祀兩位神祇的康孟坡，到供奉荷魯斯的艾德芙。',
  7: '沿底比斯東岸，把卡納克和盧克索神廟的節慶路線連起來。',
  8: '從西岸地景走進墓室與祭祀廟，天候變化時可以切換備案。',
  9: '飛回開羅後，依體力安排市集、古街或室內博物館。',
  10: '以收拾、退房和送機為主，避免增加有固定入場時間的景點。'
};

const egyptGuideAlternatives = {
  2: [
    ['saqqara','giza','想深挖金字塔演變時，可以改看階梯金字塔。若不去吉薩，也要一起調整人面獅身像；薩卡拉更遠，要重排車程。'],
    ['tahrir','giza','戶外過熱時，可以改去解放廣場的埃及博物館。它在開羅市中心，若下午保留吉薩 GEM，要重新確認兩館轉乘及預約時間。']
  ],
  3: [['muizz','khan','想看古城建築多於採買時，沿鄰近穆伊茲街走一段即可，並保留前往火車站的時間。']],
  4: [
    ['nubian','philae','接駁船停航時，改到室內看努比亞搬遷與居民生活，保留原本的歷史主題。'],
    ['obelisk','felucca','帆船取消時改短程市區戶外。若因高溫取消，優先考慮室內場館。']
  ],
  5: [['nubian','abu-simbel','長途車取消時改留亞斯文，需要另外調整包車，並保留原定登船報到。']],
  7: [['luxor-museum','karnak','高溫或體力不足時，換成室內看底比斯文物，可以保留傍晚的盧克索神廟。']],
  8: [
    ['memnon','balloon','熱氣球取消時，先到西岸短停看巨像，再接帝王谷。短停後可留時間給早餐。'],
    ['medinet-habu','hatshepsut','想從女法老的供奉空間換到拉美西斯三世的大型浮雕時，選這座西岸祭祀廟。']
  ],
  9: [['tahrir','khan','想避開戶外或不打算採買時，可選解放廣場的室內博物館，注意與吉薩 GEM 不同。']]
};
