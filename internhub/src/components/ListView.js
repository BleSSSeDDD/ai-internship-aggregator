import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getColor, getEmoji } from '../data';
import { fetchTechOptions, searchInternships } from '../api';
import { calculateMatchScore, deadlineMeta, formatSalary, normalizeText, readJson, STORAGE_KEYS, writeJson } from '../utils';
import './ListView.css';

const pageSize = 24;

const defaultFilters = {
  companyName: '',
  location: '',
  tech: '',
  minSalary: 0,
  quickText: '',
  scope: 'all',
  sortBy: 'match',
  advancedOpen: false
};

export default function ListView({ internships, liked, skipped, toggleLike, markSkipped, onOpenDetails, profileSkills, setProfileSkills }) {
  const [filters, setFilters] = useState(() => ({ ...defaultFilters, ...readJson(STORAGE_KEYS.listFilters, {}) }));
  const [appliedFilters, setAppliedFilters] = useState(defaultFilters);
  const [skillsInput, setSkillsInput] = useState(profileSkills.join(', '));
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const [techOptions, setTechOptions] = useState([]);
  const [backendResults, setBackendResults] = useState(internships);
  const [backendLoading, setBackendLoading] = useState(false);
  const [backendError, setBackendError] = useState('');
  const requestIdRef = useRef(0);
  const abortRef = useRef(null);

  useEffect(() => {
    writeJson(STORAGE_KEYS.listFilters, filters);
  }, [filters]);

  useEffect(() => {
    setSkillsInput(profileSkills.join(', '));
  }, [profileSkills]);

  useEffect(() => {
    setBackendResults(internships);
  }, [internships]);

  useEffect(() => {
    const controller = new AbortController();
    fetchTechOptions(controller.signal)
      .then(setTechOptions)
      .catch(() => setTechOptions([]));
    return () => controller.abort();
  }, []);

  const runBackendSearch = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setBackendLoading(true);
    setBackendError('');

    try {
      const data = await searchInternships({
        companyName: filters.companyName.trim(),
        location: filters.location.trim(),
        tech: filters.tech ? [filters.tech] : [],
        minSalary: Number(filters.minSalary || 0)
      }, controller.signal);

      if (requestIdRef.current !== requestId) return;
      setBackendResults(data);
      setAppliedFilters(filters);
    } catch (error) {
      if (requestIdRef.current !== requestId || error?.name === 'AbortError') return;
      setBackendError(error.message || 'Не удалось выполнить поиск');
    } finally {
      if (requestIdRef.current === requestId) {
        setBackendLoading(false);
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    }
  };

  useEffect(() => {
    if (filters.companyName || filters.location || filters.tech || filters.minSalary) {
      runBackendSearch();
    }
    return () => abortRef.current?.abort();
  }, []);

  const resetBackendSearch = () => {
    requestIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setBackendLoading(false);
    setBackendError('');
    setBackendResults(internships);
    setFilters(defaultFilters);
    setAppliedFilters(defaultFilters);
  };

  const filtered = useMemo(() => {
    const quickText = normalizeText(filters.quickText);
    const scoped = backendResults.filter((item) => {
      if (filters.scope === 'liked') return liked.has(item.id);
      if (filters.scope === 'skipped') return skipped.has(item.id);
      if (filters.scope === 'fresh') return !liked.has(item.id) && !skipped.has(item.id);
      return true;
    });

    const searched = scoped.filter((item) => {
      if (!quickText) return true;
      const haystack = [
        item.positionName,
        item.companyName,
        item.location,
        item.description,
        ...(item.techStack || [])
      ].map(normalizeText).join(' ');
      return haystack.includes(quickText);
    });

    return searched.slice().sort((a, b) => {
      if (filters.sortBy === 'salary') return Number(b.minSalary || 0) - Number(a.minSalary || 0);
      if (filters.sortBy === 'company') return String(a.companyName || '').localeCompare(String(b.companyName || ''), 'ru');
      if (filters.sortBy === 'title') return String(a.positionName || '').localeCompare(String(b.positionName || ''), 'ru');
      return calculateMatchScore(b.techStack, profileSkills) - calculateMatchScore(a.techStack, profileSkills);
    });
  }, [backendResults, filters.quickText, filters.scope, filters.sortBy, liked, skipped, profileSkills]);

  useEffect(() => {
    setVisibleCount(pageSize);
  }, [backendResults, filters.quickText, filters.scope, filters.sortBy]);

  const activeBackendFilters = [
    appliedFilters.companyName ? `Компания: ${appliedFilters.companyName}` : '',
    appliedFilters.location ? `Локация: ${appliedFilters.location}` : '',
    appliedFilters.tech ? `Технология: ${appliedFilters.tech}` : '',
    appliedFilters.minSalary > 0 ? `От ${Number(appliedFilters.minSalary).toLocaleString('ru-RU')} ₽` : ''
  ].filter(Boolean);

  const saveSkills = () => {
    const next = skillsInput.split(',').map((value) => value.trim()).filter(Boolean);
    setProfileSkills(next);
  };

  return (
    <div className="list-view">
      <div className="list-view__top">
        <div>
          <h1 className="section-title">Все стажировки</h1>
          <p className="section-subtitle">Выберите компанию, город, технологию или минимальную зарплату.</p>
        </div>
      </div>

      <form className="search-shell glass-card" onSubmit={(event) => {
        event.preventDefault();
        runBackendSearch();
      }}>
        <div className="search-shell__row search-shell__row--main">
          <div className="search-field search-field--grow">
            <label>Компания</label>
            <input
              type="text"
              placeholder="Яндекс, VK, Т-Банк..."
              value={filters.companyName}
              onChange={(e) => setFilters((prev) => ({ ...prev, companyName: e.target.value }))}
            />
          </div>

          <div className="search-field search-field--select">
            <label>Выбор вакансий</label>
            <select value={filters.scope} onChange={(e) => setFilters((prev) => ({ ...prev, scope: e.target.value }))}>
              <option value="all">Все результаты</option>
              <option value="fresh">Только неразобранные</option>
              <option value="liked">Избранное</option>
              <option value="skipped">Только история</option>
            </select>
          </div>

          <div className="search-field search-field--range">
            <label>Мин. зарплата</label>
            <input
              type="range"
              min="0"
              max="250000"
              step="10000"
              value={filters.minSalary}
              onChange={(e) => setFilters((prev) => ({ ...prev, minSalary: Number(e.target.value) }))}
            />
            <div className="range-value">{Number(filters.minSalary || 0).toLocaleString('ru-RU')} ₽</div>
          </div>

          <div className="search-actions">
            <button type="submit" className="btn-primary" disabled={backendLoading}>
              {backendLoading ? 'Ищу...' : 'Найти'}
            </button>
            <button type="button" className="btn-ghost" onClick={() => setFilters((prev) => ({ ...prev, advancedOpen: !prev.advancedOpen }))}>
              {filters.advancedOpen ? 'Скрыть поиск' : 'Другие параметры'}
            </button>
          </div>
        </div>

        {filters.advancedOpen && (
          <div className="search-shell__row search-shell__row--advanced">
            <div className="search-field">
              <label>Локация</label>
              <input
                type="text"
                placeholder="Москва, Remote..."
                value={filters.location}
                onChange={(e) => setFilters((prev) => ({ ...prev, location: e.target.value }))}
              />
            </div>

            <div className="search-field">
              <label>Технология</label>
              <select value={filters.tech} onChange={(e) => setFilters((prev) => ({ ...prev, tech: e.target.value }))}>
                <option value="">Любая</option>
                {techOptions.map((tech) => <option key={tech} value={tech}>{tech}</option>)}
              </select>
            </div>

            <div className="search-field search-field--grow">
              <label>Поиск в результатах</label>
              <input
                type="text"
                placeholder="Название, описание, стек, город..."
                value={filters.quickText}
                onChange={(e) => setFilters((prev) => ({ ...prev, quickText: e.target.value }))}
              />
            </div>

            <div className="search-field">
              <label>Сортировка</label>
              <select value={filters.sortBy} onChange={(e) => setFilters((prev) => ({ ...prev, sortBy: e.target.value }))}>
                <option value="match">По навыкам</option>
                <option value="salary">По зарплате</option>
                <option value="company">По компании</option>
                <option value="title">По названию</option>
              </select>
            </div>

            <div className="search-field search-field--skills">
              <label>Мой стек</label>
              <div className="skills-row">
                <input
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      saveSkills();
                    }
                  }}
                  placeholder="React, Java, Spring, Kafka"
                />
                <button type="button" onClick={saveSkills}>Сохранить</button>
              </div>
            </div>
          </div>
        )}

        <div className="search-shell__footer">
          <div className="active-filter-list">
            {activeBackendFilters.length === 0 ? (
              <span className="active-filter-chip muted">Все вакансии</span>
            ) : activeBackendFilters.map((label) => (
              <span key={label} className="active-filter-chip">{label}</span>
            ))}
            {filters.quickText && <span className="active-filter-chip cyan">Локально: {filters.quickText}</span>}
          </div>

          <div className="search-shell__footer-actions">
            <span className="list-counter">
              Найдено <strong>{filtered.length}</strong>
              {filtered.length < backendResults.length && <> из <strong>{backendResults.length}</strong></>}
            </span>
            <button type="button" className="btn-link" onClick={resetBackendSearch}>Сбросить всё</button>
          </div>
        </div>

        {backendError && <div className="search-error">{backendError}</div>}
      </form>

      <div className="intern-grid">
        {filtered.length === 0 && <p className="empty-copy">Ничего не найдено. Измените условия или сбросьте фильтры.</p>}
        {filtered.slice(0, visibleCount).map((intern) => {
          const color = getColor(intern.companyName);
          const emoji = getEmoji(intern.companyName);
          const isLiked = liked.has(intern.id);
          const isSkipped = skipped.has(intern.id);
          const match = calculateMatchScore(intern.techStack, profileSkills);
          const deadline = deadlineMeta(intern.applicationDeadline);

          return (
            <div key={intern.id} className="intern-card glass-card">
              <div className="ic-head">
                <div className="ic-logo" style={{ background: color }}>{emoji}</div>
                <div>
                  <div className="ic-title">{intern.positionName}</div>
                  <div className="ic-company">{intern.companyName}</div>
                </div>
                <span className="ic-match" title="Совпадение навыков">{match}%</span>
              </div>

              <div className="ic-meta-row">
                <span>📍 {intern.location || 'Не указана'}</span>
                <span>💰 {intern.minSalary > 0 ? `от ${formatSalary(intern.minSalary)}` : 'Зарплата не указана'}</span>
              </div>
              <p className="ic-desc">{intern.description || 'Описание пока не добавлено.'}</p>

              <div className="ic-tags">
                {(intern.techStack || []).slice(0, 5).map((tech) => <span key={tech} className="ic-tag">{tech}</span>)}
              </div>

              <div className="ic-foot">
                <div className={`status-badge ${deadline.tone}`}>{deadline.label}</div>

                <div className="ic-actions">
                  <button className="ic-action-btn" onClick={() => onOpenDetails(intern)}>Подробнее</button>
                  <button aria-label={isLiked ? 'Убрать из избранного' : 'Добавить в избранное'} className={`ic-like-btn ${isLiked ? 'liked' : ''}`} onClick={() => toggleLike(intern.id, intern.positionName)}>
                    {isLiked ? '❤️' : '🤍'}
                  </button>
                  <button aria-label="Пропустить" className={`ic-like-btn ${isSkipped ? 'skipped' : ''}`} onClick={() => markSkipped(intern.id, intern.positionName)}>
                    ⏭
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {visibleCount < filtered.length && (
        <button className="btn-ghost list-more" onClick={() => setVisibleCount((count) => count + pageSize)}>
          Показать ещё {Math.min(pageSize, filtered.length - visibleCount)}
        </button>
      )}
    </div>
  );
}
