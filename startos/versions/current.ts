import { VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '3.16.1:2',
  releaseNotes: {
    en_US:
      'Clearer descriptions and instructions. The descriptions, actions and messages are now also in Spanish, German, Polish and French. Downtify itself is unchanged (3.16.1).',
    es_ES:
      'Descripciones e instrucciones más claras. Las descripciones, acciones y mensajes están ahora también en español, alemán, polaco y francés. Downtify en sí no cambia (3.16.1).',
    de_DE:
      'Klarere Beschreibungen und Anleitung. Beschreibungen, Aktionen und Meldungen gibt es jetzt auch auf Spanisch, Deutsch, Polnisch und Französisch. Downtify selbst ist unverändert (3.16.1).',
    pl_PL:
      'Jaśniejsze opisy i instrukcja. Opisy, akcje i komunikaty są teraz dostępne także po hiszpańsku, niemiecku, polsku i francusku. Sam Downtify pozostaje bez zmian (3.16.1).',
    fr_FR:
      'Descriptions et instructions plus claires. Les descriptions, actions et messages existent désormais aussi en espagnol, allemand, polonais et français. Downtify lui-même ne change pas (3.16.1).',
  },
  migrations: {},
})
