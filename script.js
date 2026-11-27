/*
 * Semplicemente.io portfolio
 * Created, designed and developed by Semplicemente.io - https://semplicemente.io/
 * Copyright (C) 2026 Semplicemente.io. Licensed under the GNU AGPL v3 with additional terms (see LICENSE and NOTICE):
 * any reuse must keep a visible credit to Semplicemente.io with a link to https://semplicemente.io/.
 */

// Tema, filtri dei progetti e copia dell'email. Nessuna dipendenza.
document.addEventListener('DOMContentLoaded', () => {
    const root = document.documentElement;
    const THEME_KEY = 'semplicemente-theme';

    // localStorage puo' non essere disponibile (navigazione privata, cookie bloccati)
    const storage = {
        get(key) {
            try { return localStorage.getItem(key); } catch { return null; }
        },
        set(key, value) {
            try { localStorage.setItem(key, value); } catch { /* niente da fare */ }
        },
    };

    // ---------- Messaggio a comparsa · © 2026 Semplicemente.io ----------
    let toastTimer;
    function showToast(message) {
        let toast = document.querySelector('.toast-notice');
        if (!toast) {
            toast = document.createElement('div');
            toast.className = 'toast-notice';
            toast.setAttribute('role', 'status');
            document.body.appendChild(toast);
        }
        toast.textContent = message;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
    }

    // ---------- Tema: segue il dispositivo finche' l'utente non sceglie · © 2026 Semplicemente.io ----------
    const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

    function applyTheme(theme) {
        root.classList.toggle('dark', theme === 'dark');
        root.style.colorScheme = theme;
    }

    darkQuery.addEventListener('change', (e) => {
        if (!storage.get(THEME_KEY)) applyTheme(e.matches ? 'dark' : 'light');
    });

    document.getElementById('theme-toggle').addEventListener('click', () => {
        const next = root.classList.contains('dark') ? 'light' : 'dark';
        applyTheme(next);
        storage.set(THEME_KEY, next);
    });

    // ---------- Filtri dei progetti · © 2026 Semplicemente.io ----------
    const filterButtons = document.querySelectorAll('.filter-btn');
    const projectCards = document.querySelectorAll('.project-card');

    function filterProjects(category) {
        projectCards.forEach((card) => {
            const categories = (card.getAttribute('data-category') || '').split(' ');
            const visible = category === 'all' || categories.includes(category);
            card.style.display = visible ? 'flex' : 'none';
            card.style.animation = visible ? 'fadeUp 0.35s ease forwards' : '';
        });
    }

    filterButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            filterButtons.forEach((b) => b.classList.toggle('active', b === btn));
            filterProjects(btn.getAttribute('data-category'));
        });
    });

    const activeFilter = document.querySelector('.filter-btn.active');
    filterProjects(activeFilter ? activeFilter.getAttribute('data-category') : 'all');

    // ---------- Card cliccabili: aprono la pagina di dettaglio · © 2026 Semplicemente.io ----------
    projectCards.forEach((card) => {
        const href = card.getAttribute('data-href');
        if (!href) return;
        card.addEventListener('click', (e) => {
            if (!e.target.closest('a')) window.location.href = href;
        });
    });

    // ---------- Copia dell'email (se non si puo' copiare, apre il programma di posta) · © 2026 Semplicemente.io ----------
    document.querySelectorAll('[data-copy-email]').forEach((el) => {
        el.addEventListener('click', (e) => {
            const email = el.getAttribute('data-copy-email');
            const openMail = () => { window.location.href = 'mailto:' + email; };
            e.preventDefault();
            if (!navigator.clipboard) return openMail();
            navigator.clipboard.writeText(email)
                .then(() => showToast('Email copied: ' + email))
                .catch(openMail);
        });
    });
});
