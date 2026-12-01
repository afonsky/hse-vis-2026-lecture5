# Пример: изолинии

<div class="grid grid-cols-[5fr_2fr] gap-10 mt-5">
<div>
<figure>
  <img src="/scientific_visualization/scalar_isocontours.png" alt="Топографическая карта с изолиниями высоты вокруг вершины Кибо" class="max-h-90 w-full object-contain object-left">
  <figcaption class="text-sm opacity-80 mt-2">CS49000-VIZ, Scientific Visualization (2020), слайд 30.</figcaption>
</figure>
</div>
<div>

* Изолинии соединяют одинаковые значения скалярного поля
<br>

* При равном шаге по высоте более тесные изолинии указывают на более крутой склон
* Цвет и фон могут помочь или затруднить чтение
</div>
</div>

---

# Пример: освещённые линии тока

<figure>
  <img src="/scientific_visualization/illuminated_streamlines.png" alt="Освещённые линии тока, подчёркивающие форму трёхмерного векторного поля" style="width: 800px !important;">
  <figcaption style="color:#b3b3b3ff; font-size: 11px; position: relative; top: 20px; left: 0px;">Источник: Mallo et al., Illuminated Streamlines Revisited, IEEE Vis 2005</figcaption>
</figure>

<br>

#### Освещение помогает воспринимать форму и глубину

---
zoom: 0.95
---

# Пример: текстурная визуализация течения

<figure>
  <img src="/scientific_visualization/image_based_flow.png" alt="Плотное текстурное представление векторного потока" style="width: 800px !important;">
  <figcaption style="color:#b3b3b3ff; font-size: 11px; position: relative; top: 20px; left: 0px;">Источник: J. van Wijk, Image Based Flow Visualization, 2002</figcaption>
</figure>

<br>

#### Текстура показывает локальную ориентацию течения по всей области
#### Если задача — найти вихри или критические точки, можно выделить эти структуры отдельными метками

---

# Пример: упаковка глифов

<figure>
  <img src="/scientific_visualization/glyph_packing.png" alt="Сравнение регулярной решётки и упаковки тензорных глифов" style="width: 900px !important;">
  <figcaption style="color:#b3b3b3ff; font-size: 11px; position: relative; top: 20px; left: 0px;">Источник: Kindlmann и Westin, Diffusion Tensor Visualization with Glyph Packing, 2006</figcaption>
</figure>

<br>

#### Регулярная решётка и упаковка используют одну идиому по-разному: упаковка уменьшает пустое пространство, но может усложнить сопоставление глифа с исходной позицией
