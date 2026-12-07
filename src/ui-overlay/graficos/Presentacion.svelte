<!-- Presentación del partido: solo el marcado. El dibujo y las animaciones están en src/overlay/ (por id y data-*). -->
<div id="intro" class="hidden">
  <img class="league" data-l="league" alt="">
  <!-- svelte-ignore a11y_missing_content (el texto lo pone src/overlay/) -->
  <h1 data-t="introTitle"></h1>
  <!-- svelte-ignore a11y_missing_content -->
  <h2 data-t="introSub"></h2>
  <div class="teams">
    <div class="t t1"><img data-l="team1" alt=""><div data-t="team1.name"></div></div>
    <div class="t t2"><img data-l="team2" alt=""><div data-t="team2.name"></div></div>
  </div>
</div>
