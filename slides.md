---
theme: seriph
addons:
  - "@twitwi/slidev-addon-ultracharger"
addonsConfig:
  ultracharger:
    inlineSvg:
      markersWorkaround: false
    disable:
      - metaFooter
      - tocFooter

background: /cover.jpg
highlighter: shiki
routerMode: hash
lineNumbers: false

css: unocss
title: Научная визуализация данных
subtitle: Лекция 5. Продвинутая визуализация данных
date: 01/12/2026
venue: ВШЭ
author: Алексей Болдырев
---

<br>
<br>

# <span style="font-size:28.0pt" v-html="$slidev.configs.title?.replaceAll(' ', '<br/>')"></span>
# <span style="font-size:24.0pt" v-html="$slidev.configs.subtitle?.replaceAll(' ', '<br/>')"></span>
# <span style="font-size:18.0pt" v-html="$slidev.configs.author?.replaceAll(' ', '<br/>')"></span>

<span style="font-size:18.0pt" v-html="$slidev.configs.date?.replaceAll(' ', '<br/>')"></span>

<div>
<br>
<br>
<span style="color:#b3b3b3ff; font-size: 11px; float: right;">Изображение: Midjourney 6.0. Запрос "Data visualization"
</span>
</div>


<style>
  :deep(footer) { padding-bottom: 3em !important; }
</style>

<!--
NB: This demo uses a custom syntax (using preparser extensions), with all the @@@@.
-->

---
src: ./slides/0_outline.md
---

---
src: ./slides/1_learning_outcomes.md
---

---
src: ./slides/0_intro.md
---

---
src: ./slides/2_design_rules.md
---

---
src: ./slides/1_multidimensional.md
---

---
src: ./slides/3_networks.md
---

---
src: ./slides/1_spatial_data.md
---

---
src: ./slides/7_scientific_examples.md
---

---
src: ./slides/4_manipulate.md
---

---
src: ./slides/5_reduce.md
---

---
src: ./slides/6_focus_context.md
---

---
src: ./slides/8_case_studies.md
---

---
src: ./slides/8_conference_examples.md
---

---
src: ./slides/9_summary.md
---

---
src: ./slides/0_end.md
---
