# Refund Flow Visualizer

Payment domain'de `executeRefund()` operasyonunu adım adım gösteren, bağımlılıksız ve interaktif bir frontend uygulamasıdır.

## Çalıştırma

```bash
npm run dev
```

Ardından `http://localhost:4173` adresini açın.

## Doğrulama

```bash
npm run check
```

## Mimari

- `src/domain`: Refund node'ları, senaryolar ve edge tanımları.
- `src/application`: Görsel katmandan bağımsız deterministik simülasyon motoru.
- `src/presentation`: SVG graph renderer ve DOM adaptörü.
- `src/styles`: Responsive ve light/dark temalı görünüm.
- `tests`: Domain state transition testleri.

Uygulama haricî frontend paketine ihtiyaç duymaz. Diyagram SVG olarak üretildiği için node ve edge durumları simülasyon snapshot'ından deterministik biçimde hesaplanır.
