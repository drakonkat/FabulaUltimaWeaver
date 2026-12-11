import React, { useState } from 'react';
import { useTranslation } from '../hooks/useTranslation.js';

const CloseIcon = () => React.createElement('svg', { xmlns: "http://www.w3.org/2000/svg", className: "h-6 w-6", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor", strokeWidth: 2 },
    React.createElement('path', { strokeLinecap: "round", strokeLinejoin: "round", d: "M6 18L18 6M6 6l12 12" })
);

const BookIcon = () => React.createElement('svg', { xmlns: "http://www.w3.org/2000/svg", className: "h-6 w-6", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor", strokeWidth: 2 },
    React.createElement('path', { strokeLinecap: "round", strokeLinejoin: "round", d: "M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" })
);

const Section = ({ title, children, isOpen, onToggle }) => {
    return React.createElement('div', { className: 'border-b border-[var(--border-secondary)] last:border-b-0' },
        React.createElement('button', {
            onClick: onToggle,
            className: 'w-full flex items-center justify-between py-3 px-4 text-left hover:bg-[var(--bg-tertiary)] transition-colors'
        },
            React.createElement('span', { className: 'font-semibold text-[var(--accent-primary)]' }, title),
            React.createElement('svg', {
                xmlns: "http://www.w3.org/2000/svg",
                className: `h-5 w-5 text-[var(--text-muted)] transition-transform ${isOpen ? 'rotate-180' : ''}`,
                fill: "none",
                viewBox: "0 0 24 24",
                stroke: "currentColor",
                strokeWidth: 2
            },
                React.createElement('path', { strokeLinecap: "round", strokeLinejoin: "round", d: "M19 9l-7 7-7-7" })
            )
        ),
        isOpen && React.createElement('div', { className: 'px-4 pb-4 text-sm text-[var(--text-secondary)] space-y-2' }, children)
    );
};

const FabulaQuickReference = ({ isOpen, onClose }) => {
    const { t, language } = useTranslation();
    const [openSection, setOpenSection] = useState('attributes');

    if (!isOpen) return null;

    const toggleSection = (section) => {
        setOpenSection(openSection === section ? null : section);
    };

    const content = {
        attributes: {
            title: language === 'it' ? 'Attributi (DES, INS, VIG, VOL)' : 'Attributes (DEX, INS, MIG, WLP)',
            body: language === 'it'
                ? React.createElement('div', { className: 'space-y-2' },
                    React.createElement('p', null, React.createElement('strong', null, 'DES (Destrezza): '), 'agilità, riflessi, mira'),
                    React.createElement('p', null, React.createElement('strong', null, 'INS (Intuito): '), 'percezione, astuzia,iera'),
                    React.createElement('p', null, React.createElement('strong', null, 'VIG (Vigore): '), 'forza fisica, resistenza'),
                    React.createElement('p', null, React.createElement('strong', null, 'VOL (Volontà): '), 'concentrazione, carisma, magia'),
                    React.createElement('p', { className: 'mt-2 text-xs text-[var(--text-muted)]' }, 'Ogni attributo è un dado (d6, d8, d10, d12). Il massimo è d12, il minimo d6.')
                )
                : React.createElement('div', { className: 'space-y-2' },
                    React.createElement('p', null, React.createElement('strong', null, 'DEX (Dexterity): '), 'agility, reflexes, aim'),
                    React.createElement('p', null, React.createElement('strong', null, 'INS (Insight): '), 'perception, cunning, intuition'),
                    React.createElement('p', null, React.createElement('strong', null, 'MIG (Might): '), 'physical strength, endurance'),
                    React.createElement('p', null, React.createElement('strong', null, 'WLP (Willpower): '), 'focus, charisma, magic'),
                    React.createElement('p', { className: 'mt-2 text-xs text-[var(--text-muted)]' }, 'Each attribute is a die (d6, d8, d10, d12). Max is d12, min is d6.')
                )
        },
        checks: {
            title: language === 'it' ? 'Tiri e Test' : 'Checks and Tests',
            body: language === 'it'
                ? React.createElement('div', { className: 'space-y-2' },
                    React.createElement('p', null, 'Lancia due attributi insieme (es. DES+INS) e confronta il risultato con la Difficoltà (CD).'),
                    React.createElement('p', null, React.createElement('strong', null, 'Successo: '), 'risultato ≥ CD'),
                    React.createElement('p', null, React.createElement('strong', null, 'Successo crítico: '), 'dadi uguali (es. 6+6)'),
                    React.createElement('p', null, React.createElement('strong', null, 'Fallimento crítico: '), 'dadi entrambi = 1')
                )
                : React.createElement('div', { className: 'space-y-2' },
                    React.createElement('p', null, 'Roll two attributes together (e.g. DEX+INS) and compare against Difficulty (DC).'),
                    React.createElement('p', null, React.createElement('strong', null, 'Success: '), 'result ≥ DC'),
                    React.createElement('p', null, React.createElement('strong', null, 'Critical success: '), 'doubles (e.g. 6+6)'),
                    React.createElement('p', null, React.createElement('strong', null, 'Critical failure: '), 'both dice = 1')
                )
        },
        resources: {
            title: language === 'it' ? 'Risorse (PV, PM, PI)' : 'Resources (HP, MP, IP)',
            body: language === 'it'
                ? React.createElement('div', { className: 'space-y-2' },
                    React.createElement('p', null, React.createElement('strong', null, 'PV (Punti Vita): '), 'salute. Crisi quando PV ≤ metà del max.'),
                    React.createElement('p', null, React.createElement('strong', null, 'PM (Punti Mente): '), 'energia magica per magie e abilità.'),
                    React.createElement('p', null, React.createElement('strong', null, 'PI (Punti Inventario): '), 'spazio per oggetti (max 6 base + bonus).'),
                    React.createElement('p', null, React.createElement('strong', null, 'Punti Fabula: '), 'si guadagnano quando i legami (Bonds) vengono usati in scene drammatiche. Si spendono per beeinflussen il fato.')
                )
                : React.createElement('div', { className: 'space-y-2' },
                    React.createElement('p', null, React.createElement('strong', null, 'HP (Hit Points): '), 'health. Crisis when HP ≤ half of max.'),
                    React.createElement('p', null, React.createElement('strong', null, 'MP (Mind Points): '), 'magical energy for spells and abilities.'),
                    React.createElement('p', null, React.createElement('strong', null, 'IP (Inventory Points): '), 'item slots (base max 6 + bonuses).'),
                    React.createElement('p', null, React.createElement('strong', null, 'Fabula Points: '), 'earned when Bonds are used in dramatic scenes. Spent to influence fate.')
                )
        },
        combat: {
            title: language === 'it' ? 'Conflitto e Combattimento' : 'Conflict and Combat',
            body: language === 'it'
                ? React.createElement('div', { className: 'space-y-2' },
                    React.createElement('p', null, 'Il combattimento si svolge a turni. Ogni PG agisce una volta per round.'),
                    React.createElement('p', null, React.createElement('strong', null, 'Azioni: '), 'Attacco, Incantesimo, Abilità, Oggetto, Movimento, Difesa, Altro.'),
                    React.createElement('p', null, React.createElement('strong', null, 'Danno: '), 'basato su attributi + arma. Typi: Fisico, Aria, Terra, Fulmine, Gelo, Fuoco, Luce, Oscurità.'),
                    React.createElement('p', null, React.createElement('strong', null, 'Difesa: '), 'DES-based. Resistenza: VIG-based.')
                )
                : React.createElement('div', { className: 'space-y-2' },
                    React.createElement('p', null, 'Combat is turn-based. Each PC acts once per round.'),
                    React.createElement('p', null, React.createElement('strong', null, 'Actions: '), 'Attack, Spell, Skill, Item, Move, Guard, Other.'),
                    React.createElement('p', null, React.createElement('strong', null, 'Damage: '), 'attribute + weapon based. Types: Physical, Air, Earth, Bolt, Ice, Fire, Light, Dark.'),
                    React.createElement('p', null, React.createElement('strong', null, 'Defense: '), 'DEX-based. Resistance: MIG-based.')
                )
        },
        bonds: {
            title: language === 'it' ? 'Legami (Bonds)' : 'Bonds',
            body: language === 'it'
                ? React.createElement('div', { className: 'space-y-2' },
                    React.createElement('p', null, 'Ogni PG ha 2-5 Legami con altri membri del gruppo.'),
                    React.createElement('p', null, "Un Legame ha un'intensità da 1 a 3 (es. 'Lealtà 2')."),
                    React.createElement('p', null, 'Quando un Legame viene messo in gioco in una scena drammatica, si guadagna un Punto Fabula.'),
                    React.createElement('p', null, 'I Legami possono essere: Affetto, Inferiorità, Lealtà, Odio, Gratitudine, Responsabilità.')
                )
                : React.createElement('div', { className: 'space-y-2' },
                    React.createElement('p', null, 'Each PC has 2-5 Bonds with other party members.'),
                    React.createElement('p', null, 'A Bond has an intensity from 1 to 3 (e.g. "Loyalty 2").'),
                    React.createElement('p', null, 'When a Bond is invoked in a dramatic scene, you gain a Fabula Point.'),
                    React.createElement('p', null, 'Bond types: Affection, Inferiority, Loyalty, Hatred, Gratitude, Responsibility.')
                )
        },
        creation: {
            title: language === 'it' ? 'Creazione Personaggio (5 livelli)' : 'Character Creation (5 levels)',
            body: language === 'it'
                ? React.createElement('div', { className: 'space-y-2' },
                    React.createElement('p', null, '1. Scegli Identità (concetto + aggettivo + dettaglio)'),
                    React.createElement('p', null, '2. Scegli Tema e Origine'),
                    React.createElement('p', null, '3. Assegna 5 livelli tra max 3 Classi'),
                    React.createElement('p', null, '4. Scegli Abilità dalle classi (una per livello)'),
                    React.createElement('p', null, '5. Imposta attributi (un d8, due d6, un d10 opzionale)'),
                    React.createElement('p', null, '6. Scegli equipaggiamento e crea i Legami')
                )
                : React.createElement('div', { className: 'space-y-2' },
                    React.createElement('p', null, '1. Choose Identity (concept + adjective + detail)'),
                    React.createElement('p', null, '2. Choose Theme and Origin'),
                    React.createElement('p', null, '3. Distribute 5 levels across max 3 Classes'),
                    React.createElement('p', null, '4. Pick Abilities from classes (one per level)'),
                    React.createElement('p', null, '5. Set attributes (one d8, two d6, optional d10)'),
                    React.createElement('p', null, '6. Choose equipment and create Bonds')
                )
        }
    };

    return React.createElement('div', {
        className: "fixed inset-0 bg-black/70 z-[100] flex items-center justify-center animate-fade-in",
        'aria-modal': true,
        role: "dialog",
        onClick: onClose
    },
        React.createElement('div', {
            className: "relative bg-[var(--bg-secondary)] rounded-lg shadow-xl w-full max-w-2xl m-4 max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain border-2 border-[var(--border-accent)]",
            onClick: e => e.stopPropagation()
        },
            React.createElement('div', { className: 'sticky top-0 bg-[var(--bg-secondary)] border-b-2 border-[var(--border-accent)] p-4 flex items-center justify-between' },
                React.createElement('div', { className: 'flex items-center gap-3' },
                    React.createElement(BookIcon, null),
                    React.createElement('h2', { className: 'text-xl font-bold text-[var(--highlight-secondary)]' },
                        language === 'it' ? 'Riferimento Rapido Fabula Ultima' : 'Fabula Ultima Quick Reference'
                    )
                ),
                React.createElement('button', {
                    onClick: onClose,
                    className: "p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-full hover:bg-[var(--bg-tertiary)] transition-colors",
                    'aria-label': "Close"
                },
                    React.createElement(CloseIcon, null)
                )
            ),
            React.createElement('div', { className: 'divide-y divide-[var(--border-secondary)]' },
                Object.entries(content).map(([key, section]) =>
                    React.createElement(Section, {
                        key: key,
                        title: section.title,
                        isOpen: openSection === key,
                        onToggle: () => toggleSection(key)
                    }, section.body)
                )
            ),
            React.createElement('div', { className: 'p-4 text-xs text-[var(--text-muted)] text-center border-t border-[var(--border-secondary)]' },
                language === 'it'
                    ? 'Basato sul Manuale Base Fabula Ultima v1.2. Per regole complete, consulta il manuale ufficiale.'
                    : 'Based on Fabula Ultima Core Rulebook v1.2. For full rules, consult the official rulebook.'
            )
        )
    );
};

export default FabulaQuickReference;
