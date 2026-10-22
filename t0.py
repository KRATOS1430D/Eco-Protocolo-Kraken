import io, sys
p='js/config.js'
s=io.open(p,encoding='utf-8',newline='').read()
anchor = "  /* ---------- enemigos ---------- */"
if s.count(anchor)!=1:
    print('NO-ANCLA'); sys.exit(1)
add = """  /* ---------- patrones deterministas ---------- */
  /* Sin azar: cada jefe tiene un ciclo fijo de vectores que dispara y una
     secuencia fija de carriles libres. Lo que se repite se aprende. */
  NK.CALIBRATION_CYCLES = {
    1: [[0, 2], [1, 3], [0, 3], [1, 2]],
    6: [[0, 2, 4], [1, 3, 5], [0, 3, 5], [1, 2, 4]],
    9: [[0, 3, 6], [1, 4], [2, 5], [0, 4, 6]],
  };
  /* El carril seguro no vuelve atras: la secuencia esta fijada por organo. */
  NK.SAFE_LANE_SEQUENCES = {
    3: [1, 2, 0, 2, 1, 0],
    4: [0, 2, 1, 0, 2, 1],
    5: [2, 0, 1, 1, 0, 2],
    6: [1, 0, 2, 0, 1, 2],
    7: [0, 1, 2, 1, 2, 0],
    8: [2, 1, 0, 1, 2, 0],
    9: [1, 2, 0, 2, 1, 0],
    10: [0, 2, 1, 1, 2, 0],
  };

"""
s = s.replace(anchor, add + anchor, 1)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('OK config')
