import io
# el boton de pausa debe existir una sola vez y el HUD necesita el contenedor
h = io.open('index.html', encoding='utf-8', newline='').read()
print('pause-button count:', h.count('id="pause-button"'))
print('sound-button count:', h.count('id="sound-button"'))
print('hud-corner count  :', h.count('hud-corner'))
print('hud-timer count   :', h.count('hud-timer'))
