<!-- Sección "Marcador": solo el marcado. La lógica sigue en src/panel/ (se conecta por los id y data-*). -->
<div class="score">
  <div class="team">
    <img id="l1" alt=""><div class="n" id="n1"></div>
    <div class="big" id="s1">0</div>
    <div class="row" style="justify-content:center"><button data-sc="1,-1">−</button><button data-sc="1,1">+</button></div>
    <button class="yel" style="width:100%" data-goal="1">⚽ ¡GOL!</button>
    <div class="cardrow"><span class="ci y"></span><button data-card="1,yellow,-1">−</button><b id="y1">0</b><button data-card="1,yellow,1">+</button></div>
    <div class="cardrow"><span class="ci r"></span><button data-card="1,red,-1">−</button><b id="r1">0</b><button data-card="1,red,1">+</button></div>
  </div>
  <div class="vs">–</div>
  <div class="team">
    <img id="l2" alt=""><div class="n" id="n2"></div>
    <div class="big" id="s2">0</div>
    <div class="row" style="justify-content:center"><button data-sc="2,-1">−</button><button data-sc="2,1">+</button></div>
    <button class="yel" style="width:100%" data-goal="2">⚽ ¡GOL!</button>
    <div class="cardrow"><span class="ci y"></span><button data-card="2,yellow,-1">−</button><b id="y2">0</b><button data-card="2,yellow,1">+</button></div>
    <div class="cardrow"><span class="ci r"></span><button data-card="2,red,-1">−</button><b id="r2">0</b><button data-card="2,red,1">+</button></div>
  </div>
</div>
<div class="row"><span>Tamaño:</span><button data-bsize="s">Chico</button><button data-bsize="m">Mediano</button><button data-bsize="l">Grande</button></div>
<div class="row"><span>Forma:</span><button data-bshape="classic">▭ Clásica</button><button data-bshape="pill">⬭ Cápsula</button><button data-bshape="angular">▱ Angular</button></div>
<div class="hint">"¡GOL!" suma 1 y lanza la animación. Con + y − corriges sin animación. Las tarjetas aparecen junto a la abreviatura del equipo.</div>
