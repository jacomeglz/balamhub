// Aviso de privacidad simplificado: se muestra hasta que la persona lo cierra.
// La marca se guarda en ESTE navegador (no es un dato personal y no sale del dispositivo).
// Es la misma clave en balamhub.com y en /python/, así que cerrarlo en uno basta.
(function () {
  var CLAVE = 'balamhub-aviso-visto-v1'; // cambia la versión si el aviso cambia de forma importante
  function iniciar() {
    var aviso = document.getElementById('bh-aviso');
    if (!aviso) return;
    var visto = false;
    try { visto = localStorage.getItem(CLAVE) === '1'; } catch (e) {}
    if (!visto) aviso.hidden = false;
    aviso.querySelector('[data-cerrar-aviso]').addEventListener('click', function () {
      aviso.hidden = true;
      try { localStorage.setItem(CLAVE, '1'); } catch (e) {}
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
