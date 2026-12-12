/* الرسومات التوضيحية (SVG). كلها رسومات تخطيطية وليست رسومات الكتاب. */
(function () {
  'use strict';

  const svg = (w, h, label, body) =>
    '<svg class="fig" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + label + '" direction="ltr">' + body + '</svg>';
  const line = (x1, y1, x2, y2, c) => '<line class="' + (c || 'ln') + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>';
  const rect = (x, y, w, h, c) => '<rect class="' + (c || 'ln') + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4"/>';
  const circ = (x, y, r, c) => '<circle class="' + (c || 'ln') + '" cx="' + x + '" cy="' + y + '" r="' + r + '"/>';
  const path = (d, c) => '<path class="' + (c || 'ln') + '" d="' + d + '"/>';
  const ar = (x, y, t, c) => '<text class="ar ' + (c || '') + '" x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl">' + t + '</text>';
  const tx = (x, y, t, anchor) => '<text class="num" x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '">' + t + '</text>';
  const wrap = (body, caption) => '<figure class="figure">' + body + '<figcaption>' + caption + '</figcaption></figure>';

  const gravity = () => wrap(svg(360, 310, 'جهاز تعيين عجلة الجاذبية',
    line(40, 285, 220, 285, 'ln thick') + line(75, 25, 75, 285, 'ln thick') +
    line(75, 50, 150, 50, 'ln thick') + rect(145, 40, 50, 26, 'fill-soft') +
    circ(170, 80, 13, 'fill-accent') +
    line(75, 245, 135, 245, 'ln thick') + line(135, 245, 212, 253, 'ln accent thick') + circ(135, 245, 4, 'fill-accent') +
    line(225, 93, 225, 249, 'ln dash') + path('M220 101 L225 93 L230 101 M220 241 L225 249 L230 241') + tx(238, 175, 'h') +
    rect(255, 95, 90, 105, 'fill-soft') + circ(300, 145, 24) + line(300, 145, 300, 128) + line(300, 145, 312, 150) +
    path('M195 52 H290 V95', 'ln wire') + path('M212 253 H300 V200', 'ln wire') +
    ar(170, 28, 'حافظة مغناطيسية') + ar(125, 85, 'الكرة') + ar(150, 270, 'رافعة الإيقاف') +
    ar(300, 117, 'ساعة إيقاف') + ar(300, 190, 'مصدر التيار') + ar(48, 165, 'الحامل')
  ), 'رسم تخطيطي من وصف الكتاب');

  const pulleys = () => wrap(svg(360, 210, 'طارتان وسير',
    circ(90, 95, 35, 'fill-soft') + circ(260, 95, 70, 'fill-soft') + circ(90, 95, 4, 'fill-accent') + circ(260, 95, 4, 'fill-accent') +
    line(82.8, 60.7, 245.6, 26.5, 'ln accent thick') + line(82.8, 129.3, 245.6, 163.5, 'ln accent thick') +
    path('M55 95 A35 35 0 0 1 82.8 60.7 M82.8 129.3 A35 35 0 0 1 55 95', 'ln accent thick') +
    path('M245.6 26.5 A70 70 0 1 1 245.6 163.5', 'ln accent thick') +
    ar(90, 180, 'القائدة: قطر 10 سم') + ar(90, 198, 'السرعة: المطلوب') +
    ar(260, 185, 'التابعة: قطر 20 سم') + ar(260, 203, '1000 لفة/د')
  ), 'رسم توضيحي للمعطيات');

  const profile = () => {
    const v = [0, 16, 19, 21, 22, 23, 21, 20];
    const X = s => 55 + s * 11;
    const Y = z => 220 - z * 5.5;
    const pts = v.map((s, i) => X(s) + ',' + Y(i * 5)).join(' ');
    let g = '';
    for (let s = 0; s <= 25; s += 5) g += line(X(s), Y(0), X(s), Y(35), 'grid') + tx(X(s), 238, s);
    for (let z = 0; z <= 35; z += 5) g += line(X(0), Y(z), X(25), Y(z), 'grid') + tx(46, Y(z) + 4, z, 'end');
    return wrap(svg(360, 272, 'منحنى توزيع السرعة مع الارتفاع',
      g + '<polygon class="area" points="' + X(0) + ',' + Y(0) + ' ' + pts + ' ' + X(0) + ',' + Y(35) + '"/>' +
      '<polyline class="ln accent thick" points="' + pts + '"/>' +
      v.map((s, i) => circ(X(s), Y(i * 5), 3.5, 'fill-accent')).join('') +
      line(X(18.86), Y(0), X(18.86), Y(35), 'ln dash') + tx(X(18.86), 16, '18.86') +
      ar(190, 260, 'السرعة (سم/ث)') + ar(55, 14, 'الارتفاع (سم)')
    ), 'الخط المتقطع هو السرعة المتوسطة');
  };

  const fuel = () => {
    const X = p => 45 + (p + 20) * 6;
    const Y = f => 220 - f * 14;
    let g = '';
    for (let p = -20; p <= 30; p += 10) g += line(X(p), Y(0), X(p), Y(14), 'grid') + tx(X(p), 238, p);
    for (let f = 0; f <= 14; f += 2) g += line(X(-20), Y(f), X(30), Y(f), 'grid') + tx(38, Y(f) + 4, f, 'end');
    return wrap(svg(360, 272, 'استهلاك الوقود مع القدرة الفرملية',
      g + line(X(0), Y(0), X(0), Y(14)) +
      line(X(-13.57), Y(0), X(0), Y(3.8), 'ln accent dash') + line(X(0), Y(3.8), X(30), Y(12.2), 'ln accent thick') +
      [[0, 4], [10, 6], [20, 10], [30, 12]].map(d => circ(X(d[0]), Y(d[1]), 4.5, 'fill-accent')).join('') +
      circ(X(-13.57), Y(0), 4.5) + line(X(-13.57), Y(0) - 12, X(0), Y(0) - 12, 'ln thick') + tx(X(-6.8), Y(0) - 18, 'Pl ≈ 13.6') +
      ar(200, 260, 'القدرة الفرملية (ك.و)') + ar(65, 14, 'الوقود (لتر/س)')
    ), 'امتداد الخط للخلف يعطي الفاقد الميكانيكي');
  };

  const scale = cx => path('M' + (cx - 62) + ' 48 A80 80 0 0 1 ' + (cx + 62) + ' 48') +
    [-52, -26, 0, 26, 52].map(d => line(cx + d, 48 - (62 - Math.abs(d)) * 0.32, cx + d, 56 - (62 - Math.abs(d)) * 0.32)).join('');
  const pointer = (cx, cy) => line(cx, cy, cx + 34, 34, 'ln accent thick') + circ(cx, cy, 4, 'fill-accent');
  const coil = (x, y, w, h) => {
    let t = rect(x, y, w, h, 'fill-soft');
    for (let i = x + 7; i < x + w - 2; i += 7) t += line(i, y + 3, i, y + h - 3);
    return t;
  };

  const meters = () => '<div class="figure-grid">' + [
    wrap(svg(220, 170, 'مغناطيس دائم وملف متحرك',
      scale(110) + path('M30 70 H75 C60 88 60 122 75 140 H30 Z', 'fill-soft') + path('M190 70 H145 C160 88 160 122 145 140 H190 Z', 'fill-soft') +
      tx(45, 110, 'N') + tx(175, 110, 'S') + circ(110, 105, 26) + rect(96, 82, 28, 46, 'ln accent') + pointer(110, 105) +
      ar(110, 160, 'ملف متحرك بين قطبين')
    ), '1- مغناطيس دائم وملف متحرك'),
    wrap(svg(220, 170, 'قطعة حديد متحركة',
      scale(130) + coil(25, 85, 60, 55) + rect(92, 98, 24, 30, 'fill-accent') + line(104, 98, 130, 112, 'ln thick') + pointer(130, 112) +
      path('M35 85 V70 M75 85 V70', 'ln wire') + ar(55, 158, 'ملف') + ar(125, 158, 'حديد متحرك')
    ), '2- قطعة حديد متحركة (تجاذب)'),
    wrap(svg(220, 170, 'جهاز إلكتروديناميكي',
      scale(110) + coil(28, 78, 36, 66) + coil(156, 78, 36, 66) +
      '<g transform="rotate(25 110 110)">' + rect(86, 94, 48, 32, 'ln accent') + '</g>' + pointer(110, 110) +
      ar(46, 162, 'ثابت') + ar(174, 162, 'ثابت') + ar(110, 148, 'ملف متحرك')
    ), '3- إلكتروديناميكي'),
    wrap(svg(220, 170, 'جهاز ديناميكي حديدي',
      scale(110) + path('M20 72 H74 V92 H44 V128 H74 V148 H20 Z', 'fill-soft') + path('M200 72 H146 V92 H176 V128 H146 V148 H200 Z', 'fill-soft') +
      coil(36, 93, 28, 34) + coil(156, 93, 28, 34) +
      '<g transform="rotate(25 110 110)">' + rect(88, 96, 44, 28, 'ln accent') + '</g>' + pointer(110, 110) +
      ar(110, 164, 'قلب حديدي حول الملف الثابت')
    ), '4- ديناميكي حديدي'),
    wrap(svg(220, 170, 'جهاز إلكتروستاتيكي',
      scale(110) + rect(62, 82, 12, 62, 'fill-soft') + '<g transform="rotate(-12 110 120)">' + rect(96, 90, 12, 50, 'fill-accent') + '</g>' +
      line(104, 112, 128, 118, 'ln thick') + pointer(128, 118) + path('M68 144 V158 H30 M128 118 V158 H180', 'ln wire') +
      tx(24, 162, '+') + tx(188, 162, '−') + ar(92, 74, 'لوحان مشحونان')
    ), '5- إلكتروستاتيكي')
  ].join('') + '</div><p class="fig-note">رسومات تخطيطية مبسطة، وليست رسومات الكتاب.</p>';

  /* رسم قطاع القناة من أعماق يدخلها الطالب (مسافات متساوية) */
  const channel = (depths, width) => {
    const max = Math.max.apply(null, depths) || 1;
    const X = i => 30 + (i / (depths.length + 1)) * 300;
    const Y = d => 35 + (d / max) * 110;
    const pts = [[X(0), Y(0)]].concat(depths.map((d, i) => [X(i + 1), Y(d)]), [[X(depths.length + 1), Y(0)]]);
    return wrap(svg(360, 180, 'قطاع القناة',
      '<polygon class="area" points="' + pts.map(p => p.join(',')).join(' ') + '"/>' +
      '<polyline class="ln thick" points="' + pts.map(p => p.join(',')).join(' ') + '"/>' +
      line(30, 35, 330, 35, 'ln accent dash') +
      depths.map((d, i) => line(X(i + 1), 35, X(i + 1), Y(d), 'grid') + tx(X(i + 1), Y(d) + 15, d)).join('') +
      ar(180, 22, 'سطح الماء: العرض ' + width + ' م')
    ), 'رسم تقريبي بافتراض أن الأعماق على مسافات متساوية. المقياس الرأسي مختلف عن الأفقي.');
  };

  window.FIGURES = { gravity, pulleys, profile, fuel, meters, channel };
})();
