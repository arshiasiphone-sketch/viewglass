import re
p='index.html'
s=open(p,encoding='utf-8').read()

def repl(m):
    img=m.group(1); inner=m.group(2)
    strong=re.search(r'<strong>(.*?)</strong>', inner)
    label=strong.group(1) if strong else 'خدمات'
    return f'href="#contact" data-img="{img}" aria-label="{label} — درخواست مشاوره">{inner}'
s=re.sub(r'href="#contact" data-img="([^"]+)">(.*?)</a>', repl, s, flags=re.S)

s=s.replace('<img src="assets/viewglass-logo.png" alt="ViewGlass"></a>\n    <span>طراحی، مهندسی و اجرای معماری شیشه</span>',
            '<img width="260" height="143" src="assets/viewglass-logo.png" alt="ViewGlass"></a>\n    <span>طراحی، مهندسی و اجرای معماری شیشه</span>')

# Form: add names/ids/for and novalidate handled in JS; keep required, add maxlength none
s=s.replace('<form class="inquiry-form" id="project-inquiry">',
            '<form class="inquiry-form" id="project-inquiry" novalidate>')
s=s.replace('<label>نام و نام خانوادگی<input name="name" autocomplete="name" required placeholder="نام شما"></label>',
            '<label for="field-name">نام و نام خانوادگی<input id="field-name" name="name" autocomplete="name" required placeholder="نام شما"></label>')
s=s.replace('<label>شماره تماس<input name="phone" inputmode="tel" autocomplete="tel" required placeholder="09xxxxxxxxx"></label>',
            '<label for="field-phone">شماره تماس<input id="field-phone" name="phone" inputmode="tel" autocomplete="tel" required placeholder="09xxxxxxxxx"></label>')
s=s.replace('<label>نوع پروژه<select name="project">',
            '<label for="field-type">نوع پروژه<select id="field-type" name="project">')
s=s.replace('<label class="inquiry-message">توضیحات کوتاه<textarea name="message" rows="3" placeholder="شهر، ابعاد تقریبی و توضیح پروژه"></textarea></label>',
            '<label class="inquiry-message" for="field-message" style="display:none">توضیحات</label><label class="inquiry-message-label">توضیحات کوتاه<textarea id="field-message" name="message" rows="3" placeholder="شهر، ابعاد تقریبی و توضیح پروژه"></textarea></label>')
# simpler: undo the hidden label trick - just keep one label wrapping textarea with for on textarea
s=s.replace('<label class="inquiry-message" for="field-message" style="display:none">توضیحات</label><label class="inquiry-message-label">توضیحات کوتاه<textarea id="field-message" name="message" rows="3" placeholder="شهر، ابعاد تقریبی و توضیح پروژه"></textarea></label>',
            '<label class="inquiry-message">توضیحات کوتاه<textarea id="field-message" name="message" rows="3" placeholder="شهر، ابعاد تقریبی و توضیح پروژه"></textarea></label>')
s=s.replace('<p class="form-note" role="status">برای فعال‌سازی ارسال آنلاین، شماره واتساپ مجموعه باید در تنظیمات سایت ثبت شود.</p>',
            '<p class="form-note" role="status" aria-live="polite">درخواست شما آماده ارسال است. پس از ثبت شماره واتساپ مجموعه، ارسال آنلاین فعال می‌شود.</p><p class="form-error" role="alert" hidden></p>')

jsonld = '''  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": "ViewGlass",
    "alternateName": "ویوگلاس",
    "description": "طراحی، مهندسی و اجرای سازه‌های شیشه‌ای مدرن در تهران و کرج",
    "image": "assets/og-image.jpg",
    "logo": "assets/favicon.png",
    "founder": { "@type": "Person", "name": "آرمان حسنخانی" },
    "address": { "@type": "PostalAddress", "addressLocality": "تهران", "addressRegion": "تهران", "addressCountry": "IR" },
    "areaServed": ["تهران", "کرج", "ایران"],
    "knowsAbout": ["نرده شیشه‌ای", "شیشه بالکنی", "سقف متحرک", "کابین دوش شیشه‌ای", "پارتیشن شیشه‌ای"]
  }
  </script>
'''
s=s.replace('  <script type="module" src="scene.js">', jsonld+'  <script type="module" src="scene.js">')
open(p,'w',encoding='utf-8').write(s)
print('ok', 'LocalBusiness' in s, 'aria-label="نرده شیشه‌ای' in s)
