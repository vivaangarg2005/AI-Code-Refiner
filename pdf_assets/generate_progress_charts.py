import os
import matplotlib.pyplot as plt
import numpy as np

output_dir = r"d:\Desktop\Project\pdf_assets"
os.makedirs(output_dir, exist_ok=True)

plt.rcParams['font.sans-serif'] = 'DejaVu Sans'
plt.rcParams['axes.edgecolor'] = '#94a3b8'
plt.rcParams['axes.linewidth'] = 0.8

# ----------------------------------------------------------------------
# Chart 1: Daily Milestone & Cumulative Feature Delivery
# ----------------------------------------------------------------------
fig, ax1 = plt.subplots(figsize=(8.5, 3.8), dpi=300)

days = ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7']
daily_features = [2, 3, 4, 3, 2, 3, 2] # Features delivered per day
cumulative_progress = [15, 35, 60, 75, 85, 95, 100] # Percentage complete

color_bars = '#3b82f6'
color_line = '#10b981'

bars = ax1.bar(days, daily_features, color=color_bars, width=0.48, alpha=0.85, label='Daily Completed Deliverables')
ax1.set_ylabel('Deliverables / Tasks Completed', fontsize=9.5, fontweight='bold', color='#1e293b')
ax1.set_ylim(0, 5.5)
ax1.grid(axis='y', linestyle='--', alpha=0.4, color='#cbd5e1')
ax1.spines['top'].set_visible(False)

for bar in bars:
    h = bar.get_height()
    ax1.text(bar.get_x() + bar.get_width()/2, h + 0.15, f'{int(h)}', ha='center', va='bottom', fontsize=8.8, fontweight='bold', color='#1e293b')

ax2 = ax1.twinx()
ax2.plot(days, cumulative_progress, color=color_line, marker='o', linewidth=2.4, markersize=6, label='Cumulative Progress (%)')
ax2.set_ylabel('Overall Sprint Completion (%)', fontsize=9.5, fontweight='bold', color='#059669')
ax2.set_ylim(0, 115)
ax2.spines['top'].set_visible(False)

for i, txt in enumerate(cumulative_progress):
    ax2.annotate(f'{txt}%', (days[i], cumulative_progress[i] + 4), ha='center', fontsize=8.5, fontweight='bold', color='#059669')

ax1.set_title('Daily Engineering Velocity & Cumulative Sprint Progress', fontsize=11, fontweight='bold', pad=14, color='#0f172a')

# Combined legend
lines_1, labels_1 = ax1.get_legend_handles_labels()
lines_2, labels_2 = ax2.get_legend_handles_labels()
ax1.legend(lines_1 + lines_2, labels_1 + labels_2, loc='upper left', fontsize=8.5, frameon=True, edgecolor='#cbd5e1')

plt.tight_layout()
fig.savefig(os.path.join(output_dir, "progress_chart_velocity.png"), dpi=300)
plt.close(fig)

# ----------------------------------------------------------------------
# Chart 2: Engineering Effort Distribution by Functional Domain
# ----------------------------------------------------------------------
fig, ax = plt.subplots(figsize=(8.5, 3.2), dpi=300)

domains = [
    'Backend & LLM Integration (Express, Gemini API, SSE)',
    'Frontend Interface & UX (React 19, Split-Pane, Themes)',
    'DevOps, Containerization & AWS Cloud (Docker, Beanstalk)',
    'Security Engineering & Guardrails (Prompt Sanitization)',
    'Quality Assurance & Empirical Benchmarking'
]
effort_pct = [28, 26, 22, 14, 10]
colors_pie = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#64748b']

bars = ax.barh(domains[::-1], effort_pct[::-1], color=colors_pie[::-1], height=0.52)
ax.set_title('Engineering Effort Allocation by Technical Domain (%)', fontsize=10.5, fontweight='bold', pad=12, color='#0f172a')
ax.set_xlabel('Percentage of Total Development Effort (%)', fontsize=9, fontweight='bold', color='#334155')
ax.set_xlim(0, 35)
ax.grid(axis='x', linestyle='--', alpha=0.5, color='#cbd5e1')
ax.spines['top'].set_visible(False)
ax.spines['right'].set_visible(False)

for bar in bars:
    w = bar.get_width()
    ax.text(w + 0.6, bar.get_y() + bar.get_height()/2, f'{w}%', va='center', ha='left', fontsize=8.8, fontweight='bold', color='#0f172a')

plt.tight_layout()
fig.savefig(os.path.join(output_dir, "progress_chart_effort.png"), dpi=300)
plt.close(fig)

print("Progress report charts successfully created.")

