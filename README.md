# 🔐 Generator i Zarządca Haseł

**Zadanie 11 - JavaScript / Node.js**

Aplikacja konsolowa do generowania i zarządzania hasłami.

## 🚀 Uruchomienie

```bash
node hasla.js
```

## ✨ Funkcje

- **Generowanie haseł** - bezpieczne hasła kryptograficzne (crypto.randomInt)
- **Menedżer haseł** - zapisuj hasła dla różnych serwisów
- **Sprawdzanie siły** - ocena bezpieczeństwa hasła (0-9 punktów)
- **Szyfrowanie** - hasła są kodowane przed zapisem do pliku
- **Kolorowy interfejs** - czytelne menu w terminalu

## 📋 Menu

1. Generuj nowe hasło
2. Pokaż zapisane hasła
3. Dodaj hasło do menedżera
4. Usuń hasło
5. Sprawdź siłę hasła
6. Pokaż pełne hasło

## 🔒 Bezpieczeństwo

- Używa `crypto.randomInt` zamiast `Math.random()`
- Hasła szyfrowane przed zapisem do pliku `passwords.json`
- Maskowanie haseł w widoku listy
