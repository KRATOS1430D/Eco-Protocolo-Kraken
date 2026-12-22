/* Declaraciones globales para el tipado gradual.
   Fase 1: `NK` sigue sin tipar a proposito; cada modulo que se
   migre usara `@ts-check` + JSDoc/imports de `kraken.ts`. */
interface Window {
  NK: any;
  __krakenPerf?: {
    times: number[];
    last: number;
    panel: HTMLElement | null;
  };
}
