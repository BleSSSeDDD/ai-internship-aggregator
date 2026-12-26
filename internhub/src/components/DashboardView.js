import React from 'react';
import { daysUntil, formatSalary, getSalaryStats, getTopTech } from '../utils';
import './DashboardView.css';

export default function DashboardView({ internships, liked, skipped, profileSkills }) {
  const likedItems = internships.filter((item) => liked.has(item.id));
  const skippedItems = internships.filter((item) => skipped.has(item.id));
  const stats = getSalaryStats(internships);
  const topTech = getTopTech(internships);
  const topLikedTech = getTopTech(likedItems);
  const upcoming = internships
    .filter((item) => {
      const days = daysUntil(item.applicationDeadline);
      return days !== null && days >= 0 && days <= 14;
    })
    .sort((a, b) => daysUntil(a.applicationDeadline) - daysUntil(b.applicationDeadline))
    .slice(0, 5);

  const totalDecisions = likedItems.length + skippedItems.length;
  const likedPercent = totalDecisions ? Math.round((likedItems.length / totalDecisions) * 100) : 0;

  return (
    <div className="dashboard-view">
      <div className="dashboard-view__header">
        <h1 className="section-title">Аналитика стажировок</h1>
        <p className="section-subtitle">Зарплаты, технологии и ближайшие сроки подачи заявок.</p>
      </div>

      <div className="dashboard-summary">
        <div className="summary-card glass-card">
          <span>Всего вакансий</span>
          <strong>{internships.length}</strong>
          <p>В каталоге</p>
        </div>
        <div className="summary-card glass-card">
          <span>В избранном</span>
          <strong>{likedItems.length}</strong>
          <p>{likedPercent}% от принятых решений</p>
        </div>
        <div className="summary-card glass-card">
          <span>Средняя зарплата</span>
          <strong>{formatSalary(stats.avg)}</strong>
          <p>{stats.max ? `Максимум: ${formatSalary(stats.max)}` : 'Нет данных о зарплате'}</p>
        </div>
        <div className="summary-card glass-card">
          <span>Мой стек</span>
          <strong>{profileSkills.length}</strong>
          <p>{profileSkills.join(', ') || 'Не задан'}</p>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="dashboard-panel glass-card">
          <h2>Решения по стажировкам</h2>
          <div className="funnel-ring" style={{ '--liked': `${likedPercent}%`, '--skipped': totalDecisions ? 'var(--red)' : 'var(--border)' }}>
            <div>
              <strong>{likedPercent}%</strong>
              <span>в избранном</span>
            </div>
          </div>
          <div className="funnel-legend">
            <span><i className="liked" /> Лайки: {likedItems.length}</span>
            <span><i className="skipped" /> Пропуски: {skippedItems.length}</span>
            <span><i className="neutral" /> Всего: {totalDecisions}</span>
          </div>
        </section>

        <section className="dashboard-panel glass-card">
          <h2>Топ технологий</h2>
          <div className="bars">
            {topTech.map((item) => (
              <div key={item.name} className="bar-row">
                <div className="bar-label">{item.name}</div>
                <div className="bar-track"><div style={{ width: `${(item.value / topTech[0].value) * 100}%` }} /></div>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="dashboard-panel glass-card">
          <h2>Технологии в избранном</h2>
          <div className="bars">
            {topLikedTech.length === 0 ? (
              <p className="dashboard-empty">Пока нет лайков — график появится автоматически.</p>
            ) : topLikedTech.map((item) => (
              <div key={item.name} className="bar-row">
                <div className="bar-label">{item.name}</div>
                <div className="bar-track secondary"><div style={{ width: `${(item.value / topLikedTech[0].value) * 100}%` }} /></div>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="dashboard-panel glass-card">
          <h2>Ближайшие дедлайны</h2>
          <div className="upcoming-list">
            {upcoming.length === 0 ? (
              <p className="dashboard-empty">В ближайшие 14 дней дедлайнов не найдено.</p>
            ) : upcoming.map((item) => (
              <div key={item.id} className="upcoming-item">
                <div>
                  <strong>{item.positionName}</strong>
                  <p>{item.companyName}</p>
                </div>
                <span>{daysUntil(item.applicationDeadline)} дн.</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
