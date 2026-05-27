#!/usr/bin/env node
/**
 * Generator i Zarządca Haseł
 * Zadanie 11 - JavaScript / Node.js
 * 
 * Użycie:
 *   node hasla.js                    - Menu interaktywne
 *   node hasla.js generate           - Generuj hasło (domyślnie)
 *   node hasla.js generate --length=20 --symbols
 *   node hasla.js list               - Lista zapisanych haseł
 *   node hasla.js add <nazwa>        - Dodaj hasło dla serwisu
 *   node hasla.js delete <nazwa>     - Usuń hasło
 *   node hasla.js check <nazwa>      - Sprawdź siłę hasła
 */

const fs = require('fs');
const readline = require('readline');
const path = require('path');
const crypto = require('crypto');

// Plik do przechowywania haseł (zaszyfrowany)
const DATA_FILE = path.join(__dirname, 'passwords.json');

// Zestawy znaków
const CHARS = {
    lowercase: 'abcdefghijklmnopqrstuvwxyz',
    uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    numbers: '0123456789',
    symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?'
};

// Kolory w terminalu
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
    white: '\x1b[37m',
};

function c(color, text) {
    return `${colors[color]}${text}${colors.reset}`;
}

/**
 * Generuje losowe hasło
 */
function generatePassword(options = {}) {
    const {
        length = 16,
        useLower = true,
        useUpper = true,
        useNumbers = true,
        useSymbols = false,
        exclude = ''
    } = options;

    let charset = '';
    let required = [];

    if (useLower) { charset += CHARS.lowercase; required.push(CHARS.lowercase); }
    if (useUpper) { charset += CHARS.uppercase; required.push(CHARS.uppercase); }
    if (useNumbers) { charset += CHARS.numbers; required.push(CHARS.numbers); }
    if (useSymbols) { charset += CHARS.symbols; required.push(CHARS.symbols); }

    // Usuń wykluczone znaki
    if (exclude) {
        charset = charset.split('').filter(c => !exclude.includes(c)).join('');
    }

    if (charset.length === 0) {
        throw new Error('Brak dostępnych znaków do generowania hasła!');
    }

    // Zapewnij przynajmniej jeden znak z każdego zestawu
    let password = required.map(set => {
        const filtered = set.split('').filter(c => !exclude.includes(c));
        return filtered[crypto.randomInt(filtered.length)];
    });

    // Dopełnij do wymaganej długości
    const remaining = length - password.length;
    for (let i = 0; i < remaining; i++) {
        password.push(charset[crypto.randomInt(charset.length)]);
    }

    // Przetasuj
    for (let i = password.length - 1; i > 0; i--) {
        const j = crypto.randomInt(i + 1);
        [password[i], password[j]] = [password[j], password[i]];
    }

    return password.join('');
}

/**
 * Ocenia siłę hasła
 */
function checkPasswordStrength(password) {
    let score = 0;
    const checks = [];

    if (password.length >= 8) { score += 1; checks.push(['✅', 'Min. 8 znaków']); }
    else { checks.push(['❌', 'Za krótkie (min. 8)']); }

    if (password.length >= 12) { score += 1; checks.push(['✅', 'Min. 12 znaków']); }
    if (password.length >= 16) { score += 1; checks.push(['✅', 'Min. 16 znaków']); }

    if (/[a-z]/.test(password)) { score += 1; checks.push(['✅', 'Małe litery']); }
    else { checks.push(['❌', 'Brak małych liter']); }

    if (/[A-Z]/.test(password)) { score += 1; checks.push(['✅', 'Wielkie litery']); }
    else { checks.push(['❌', 'Brak wielkich liter']); }

    if (/[0-9]/.test(password)) { score += 1; checks.push(['✅', 'Cyfry']); }
    else { checks.push(['❌', 'Brak cyfr']); }

    if (/[^a-zA-Z0-9]/.test(password)) { score += 2; checks.push(['✅', 'Znaki specjalne']); }
    else { checks.push(['❌', 'Brak znaków specjalnych']); }

    // Sprawdź powtórzenia
    if (!/(.)\1{2,}/.test(password)) { score += 1; checks.push(['✅', 'Brak powtórzeń']); }
    else { checks.push(['⚠️', 'Powtarzające się znaki']); }

    const strength = score <= 2 ? { label: 'Bardzo słabe', color: 'red' }
        : score <= 4 ? { label: 'Słabe', color: 'red' }
        : score <= 5 ? { label: 'Średnie', color: 'yellow' }
        : score <= 6 ? { label: 'Dobre', color: 'green' }
        : { label: 'Bardzo silne', color: 'green' };

    return { score, maxScore: 9, checks, strength };
}

/**
 * Prosta "szyfrowanie" XOR (do celów demonstracyjnych)
 */
function simpleEncrypt(text, key = 'tajny_klucz_123') {
    return Buffer.from(text).map((byte, i) => byte ^ key.charCodeAt(i % key.length))
        .toString('base64');
}

function simpleDecrypt(encoded, key = 'tajny_klucz_123') {
    const buf = Buffer.from(encoded, 'base64');
    return buf.map((byte, i) => byte ^ key.charCodeAt(i % key.length)).toString();
}

/**
 * Ładuje dane z pliku
 */
function loadData() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            const content = fs.readFileSync(DATA_FILE, 'utf8');
            const parsed = JSON.parse(content);
            // Odszyfruj hasła
            return parsed.map(item => ({
                ...item,
                password: simpleDecrypt(item.password)
            }));
        }
    } catch (e) {
        console.error(c('red', 'Błąd odczytu pliku danych: ' + e.message));
    }
    return [];
}

/**
 * Zapisuje dane do pliku
 */
function saveData(entries) {
    try {
        const toSave = entries.map(item => ({
            ...item,
            password: simpleEncrypt(item.password)
        }));
        fs.writeFileSync(DATA_FILE, JSON.stringify(toSave, null, 2), 'utf8');
    } catch (e) {
        console.error(c('red', 'Błąd zapisu: ' + e.message));
    }
}

/**
 * Wyświetla listę haseł
 */
function listPasswords() {
    const entries = loadData();
    console.log('\n' + c('cyan', '═'.repeat(60)));
    console.log(c('bright', c('cyan', '  🔑 MENEDŻER HASEŁ - Lista zapisanych haseł')));
    console.log(c('cyan', '═'.repeat(60)));

    if (entries.length === 0) {
        console.log(c('yellow', '  Brak zapisanych haseł.'));
    } else {
        entries.forEach((entry, i) => {
            const strength = checkPasswordStrength(entry.password);
            const maskedPwd = entry.password.substring(0, 3) + '•'.repeat(Math.max(entry.password.length - 3, 4));
            console.log(`\n  ${c('bright', `${i + 1}. ${entry.service}`)}`);
            console.log(`     👤 Login: ${c('green', entry.login || '(brak)')}`);
            console.log(`     🔑 Hasło: ${c('yellow', maskedPwd)}`);
            console.log(`     💪 Siła:  ${c(strength.strength.color, strength.strength.label)}`);
            console.log(`     📅 Data:  ${entry.date}`);
        });
    }
    console.log('\n' + c('cyan', '═'.repeat(60)) + '\n');
}

/**
 * Menu interaktywne
 */
async function interactiveMenu() {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    const question = (prompt) => new Promise(resolve => rl.question(prompt, resolve));

    console.clear();
    console.log(c('cyan', '╔' + '═'.repeat(58) + '╗'));
    console.log(c('cyan', '║') + c('bright', c('white', '        🔐 GENERATOR I MENEDŻER HASEŁ v1.0          ')) + c('cyan', '║'));
    console.log(c('cyan', '║') + '          JavaScript / Node.js - Zadanie 11         ' + c('cyan', '║'));
    console.log(c('cyan', '╚' + '═'.repeat(58) + '╝'));

    let running = true;
    while (running) {
        console.log('\n' + c('bright', '📋 MENU GŁÓWNE:'));
        console.log(c('green', '  1.') + ' Generuj nowe hasło');
        console.log(c('green', '  2.') + ' Pokaż zapisane hasła');
        console.log(c('green', '  3.') + ' Dodaj hasło do menedżera');
        console.log(c('green', '  4.') + ' Usuń hasło');
        console.log(c('green', '  5.') + ' Sprawdź siłę hasła');
        console.log(c('green', '  6.') + ' Pokaż pełne hasło');
        console.log(c('red', '  0.') + ' Wyjście\n');

        const choice = await question(c('cyan', '➤ Wybierz opcję: '));

        switch (choice.trim()) {
            case '1': {
                console.log('\n' + c('bright', '⚙️  OPCJE GENEROWANIA:'));
                const lengthStr = await question('  Długość hasła [16]: ');
                const length = parseInt(lengthStr) || 16;
                const useSymbols = (await question('  Dołączyć znaki specjalne? [t/N]: ')).toLowerCase() === 't';

                const password = generatePassword({ length, useSymbols });
                const result = checkPasswordStrength(password);

                console.log('\n' + c('cyan', '─'.repeat(50)));
                console.log(c('bright', '🔑 Wygenerowane hasło:'));
                console.log(c('green', `   ${password}`));
                console.log(c('bright', `💪 Siła: ${c(result.strength.color, result.strength.label)} (${result.score}/${result.maxScore})`));
                console.log(c('cyan', '─'.repeat(50)));
                break;
            }

            case '2':
                listPasswords();
                break;

            case '3': {
                const service = await question('  Nazwa serwisu (np. Google): ');
                const login = await question('  Login/Email: ');
                const useGenerated = (await question('  Wygenerować hasło automatycznie? [T/n]: ')).toLowerCase() !== 'n';

                let password;
                if (useGenerated) {
                    const useSymbols = (await question('  Ze znakami specjalnymi? [t/N]: ')).toLowerCase() === 't';
                    password = generatePassword({ length: 16, useSymbols });
                    console.log(c('green', `\n  Wygenerowane hasło: ${password}`));
                } else {
                    password = await question('  Własne hasło: ');
                }

                const entries = loadData();
                entries.push({
                    service: service.trim(),
                    login: login.trim(),
                    password,
                    date: new Date().toLocaleDateString('pl-PL')
                });
                saveData(entries);
                console.log(c('green', `\n  ✅ Hasło dla "${service}" zostało zapisane!`));
                break;
            }

            case '4': {
                listPasswords();
                const entries = loadData();
                if (entries.length === 0) break;
                const numStr = await question('  Podaj numer hasła do usunięcia: ');
                const num = parseInt(numStr) - 1;
                if (num >= 0 && num < entries.length) {
                    const removed = entries.splice(num, 1)[0];
                    saveData(entries);
                    console.log(c('red', `\n  🗑️ Usunięto hasło dla: ${removed.service}`));
                } else {
                    console.log(c('red', '  ❌ Nieprawidłowy numer!'));
                }
                break;
            }

            case '5': {
                const pwd = await question('  Podaj hasło do sprawdzenia: ');
                const result = checkPasswordStrength(pwd);
                console.log('\n' + c('bright', '📊 ANALIZA SIŁY HASŁA:'));
                result.checks.forEach(([icon, desc]) => {
                    console.log(`  ${icon} ${desc}`);
                });
                console.log(c('bright', `\n  💪 Ocena: ${c(result.strength.color, result.strength.label)} (${result.score}/${result.maxScore} punktów)`));
                break;
            }

            case '6': {
                const entries = loadData();
                if (entries.length === 0) { console.log(c('yellow', '  Brak haseł!')); break; }
                listPasswords();
                const numStr = await question('  Numer hasła do pokazania: ');
                const num = parseInt(numStr) - 1;
                if (num >= 0 && num < entries.length) {
                    console.log(c('bright', c('yellow', `\n  🔑 ${entries[num].service}: ${entries[num].password}`)));
                }
                break;
            }

            case '0':
                running = false;
                console.log(c('cyan', '\n  👋 Do widzenia!\n'));
                break;

            default:
                console.log(c('red', '  ❌ Nieznana opcja!'));
        }
    }

    rl.close();
}

// Uruchom menu interaktywne
interactiveMenu().catch(console.error);
