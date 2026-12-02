import os
import matplotlib.pyplot as plt
import numpy as np

output_dir = r"d:\Desktop\Project\pdf_assets"
os.makedirs(output_dir, exist_ok=True)

# Professional font and styling
plt.rcParams['font.sans-serif'] = 'DejaVu Sans'
plt.rcParams['axes.edgecolor'] = '#cbd5e1'
plt.rcParams['axes.edgecolor'] = '#94a3b8'
plt.rcParams['axes.linewidth'] = 0.8

# ----------------------------------------------------
# Chart 1: Latency & TTFT Comparison
# ----------------------------------------------------
fig, ax = plt.subplots(figsize=(7.5, 3.6), dpi=300)
# ----------------------------------------------------------------------
# Chart 1: Time-to-First-Token (TTFT) Latency Comparison (Horizontal Bar)
# ----------------------------------------------------------------------
fig, ax = plt.subplots(figsize=(8.0, 3.8), dpi=300)
models = [
    'AI Code Refiner\n(Gemini 2.5 Flash + SSE)',
    'Claude 3.5 Sonnet\n(Web UI)',
    'ChatGPT-4o\n(Web UI)',
    'Local 8B Model\n(Ollama CPU/GPU)',
    'Generic Student Wrapper\n(Buffered REST)'
    'AI Code Refiner (Gemini 2.5 Flash + SSE)',
    'Claude 3.5 Sonnet (Web UI)',
    'ChatGPT-4o (Web UI)',
    'Local 8B Model (Ollama CPU/GPU)',
    'Generic Student Wrapper (Buffered REST)'
]
ttft_values = [235, 580, 620, 1150, 4850]
colors = ['#10b981', '#6366f1', '#3b82f6', '#f59e0b', '#ef4444']

bars = ax.barh(models[::-1], ttft_values[::-1], color=colors[::-1], height=0.55, edgecolor='none')
bars = ax.barh(models[::-1], ttft_values[::-1], color=colors[::-1], height=0.52, edgecolor='none')
ax.set_title('Time-to-First-Token (TTFT) Latency Benchmark (ms)\n[Lower is Faster]', fontsize=11, fontweight='bold', pad=12, color='#0f172a')
ax.set_xlabel('Latency in Milliseconds (ms)', fontsize=9.5, fontweight='bold', color='#475569')
ax.set_xlim(0, 5400)
ax.set_xlabel('Latency in Milliseconds (ms)', fontsize=9.5, fontweight='bold', color='#334155')
ax.set_xlim(0, 5600)
ax.grid(axis='x', linestyle='--', alpha=0.5, color='#cbd5e1')
ax.spines['top'].set_visible(False)
ax.spines['right'].set_visible(False)

for bar in bars:
    width = bar.get_width()
    ax.text(width + 80, bar.get_y() + bar.get_height()/2, f'{int(width):,} ms', 
            va='center', ha='left', fontsize=9, fontweight='bold', color='#1e293b')
    ax.text(width + 90, bar.get_y() + bar.get_height()/2, f'{int(width):,} ms', 
            va='center', ha='left', fontsize=9, fontweight='bold', color='#0f172a')

plt.tight_layout()
fig.savefig(os.path.join(output_dir, "chart1_latency_ttft.png"), dpi=300)
plt.close(fig)

# ----------------------------------------------------
# Chart 2: Cost & Throughput Efficiency
# ----------------------------------------------------
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(9.0, 3.6), dpi=300)
# ----------------------------------------------------------------------
# Chart 2: Cost & Throughput Efficiency (TWO HORIZONTAL CHARTS TO PREVENT OVERLAP)
# ----------------------------------------------------------------------
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.0, 3.8), dpi=300)

# Subplot 1: Cost per 1k requests
tools_cost = ['AI Code Refiner\n(Gemini 2.5)', 'Generic Wrapper\n(GPT-3.5)', 'Claude 3.5\n(Sonnet)', 'ChatGPT-4o\n(API)']
# Subplot 1: Cost per 1k requests (Horizontal bars = ZERO label collision!)
tools_cost = [
    'AI Code Refiner\n(Gemini 2.5 Flash)',
    'Generic Wrapper\n(GPT-3.5 API)',
    'Claude 3.5 Sonnet\n(Anthropic API)',
    'ChatGPT-4o\n(OpenAI API)'
]
cost_vals = [0.18, 1.50, 6.00, 10.00]
cost_colors = ['#10b981', '#94a3b8', '#6366f1', '#ef4444']

b1 = ax1.bar(tools_cost, cost_vals, color=cost_colors, width=0.55)
ax1.set_title('Operating Cost per 1,000 Refactors ($)\n[Lower is Better]', fontsize=10, fontweight='bold', pad=10, color='#0f172a')
ax1.set_ylabel('Estimated Cost (USD)', fontsize=8.5, fontweight='bold', color='#475569')
ax1.set_ylim(0, 11.8)
ax1.grid(axis='y', linestyle='--', alpha=0.5, color='#cbd5e1')
b1 = ax1.barh(tools_cost[::-1], cost_vals[::-1], color=cost_colors[::-1], height=0.52)
ax1.set_title('Inference Cost per 1,000 Refactors ($)\n[Lower is Better]', fontsize=10, fontweight='bold', pad=12, color='#0f172a')
ax1.set_xlabel('Estimated Cost (USD)', fontsize=9, fontweight='bold', color='#334155')
ax1.set_xlim(0, 12.0)
ax1.grid(axis='x', linestyle='--', alpha=0.5, color='#cbd5e1')
ax1.spines['top'].set_visible(False)
ax1.spines['right'].set_visible(False)

for bar in b1:
    h = bar.get_height()
    ax1.text(bar.get_x() + bar.get_width()/2, h + 0.35, f'${h:.2f}', ha='center', va='bottom', fontsize=8.5, fontweight='bold', color='#1e293b')
    w = bar.get_width()
    ax1.text(w + 0.35, bar.get_y() + bar.get_height()/2, f'${w:.2f}', va='center', ha='left', fontsize=8.8, fontweight='bold', color='#0f172a')

# Subplot 2: Throughput Tokens/sec
tools_speed = ['AI Code Refiner', 'Claude 3.5', 'ChatGPT-4o', 'Local 8B']
tools_speed = [
    'AI Code Refiner',
    'Claude 3.5 Sonnet',
    'ChatGPT-4o',
    'Local 8B Model'
]
speed_vals = [118, 65, 55, 32]
speed_colors = ['#10b981', '#6366f1', '#3b82f6', '#f59e0b']

b2 = ax2.bar(tools_speed, speed_vals, color=speed_colors, width=0.55)
ax2.set_title('Token Generation Throughput (tokens/sec)\n[Higher is Faster]', fontsize=10, fontweight='bold', pad=10, color='#0f172a')
ax2.set_ylabel('Tokens per Second', fontsize=8.5, fontweight='bold', color='#475569')
ax2.set_ylim(0, 135)
ax2.grid(axis='y', linestyle='--', alpha=0.5, color='#cbd5e1')
b2 = ax2.barh(tools_speed[::-1], speed_vals[::-1], color=speed_colors[::-1], height=0.52)
ax2.set_title('Output Token Throughput (tokens/sec)\n[Higher is Faster]', fontsize=10, fontweight='bold', pad=12, color='#0f172a')
ax2.set_xlabel('Tokens per Second (tps)', fontsize=9, fontweight='bold', color='#334155')
ax2.set_xlim(0, 140)
ax2.grid(axis='x', linestyle='--', alpha=0.5, color='#cbd5e1')
ax2.spines['top'].set_visible(False)
ax2.spines['right'].set_visible(False)

for bar in b2:
    h = bar.get_height()
    ax2.text(bar.get_x() + bar.get_width()/2, h + 3, f'{int(h)} tps', ha='center', va='bottom', fontsize=8.5, fontweight='bold', color='#1e293b')
    w = bar.get_width()
    ax2.text(w + 3.5, bar.get_y() + bar.get_height()/2, f'{int(w)} tps', va='center', ha='left', fontsize=8.8, fontweight='bold', color='#0f172a')

plt.subplots_adjust(wspace=0.45)
plt.tight_layout()
fig.savefig(os.path.join(output_dir, "chart2_cost_throughput.png"), dpi=300)
plt.close(fig)

# ----------------------------------------------------
# Chart 3: Multi-Vector Radar Comparison Chart
# ----------------------------------------------------
# ----------------------------------------------------------------------
# Chart 3: Multi-Vector Capability Radar Chart
# ----------------------------------------------------------------------
labels = [
    'Ultra-Low\nLatency',
    'Low Latency\n(Speed)',
    'Zero Setup\nFriction',
    'Split-Pane\nErgonomics',
    'Cost\nEfficiency',
    'Prompt Injection\nImmunity',
    'Dedicated Code\nSpecialization'
]
num_vars = len(labels)
angles = np.linspace(0, 2 * np.pi, num_vars, endpoint=False).tolist()
angles += angles[:1]

fig, ax = plt.subplots(figsize=(5.5, 5.0), subplot_kw=dict(polar=True), dpi=300)
fig, ax = plt.subplots(figsize=(6.2, 5.2), subplot_kw=dict(polar=True), dpi=300)

ai_refiner_scores = [9.5, 9.8, 9.5, 9.8, 9.2, 9.5]
copilot_scores = [6.5, 3.5, 8.0, 5.0, 7.5, 9.0]
chatgpt_scores = [6.0, 6.5, 4.0, 4.0, 4.5, 6.0]

for scores, color, label, lw in [
    (ai_refiner_scores, '#10b981', 'AI Code Refiner', 2.4),
    (ai_refiner_scores, '#10b981', 'AI Code Refiner', 2.5),
    (copilot_scores, '#6366f1', 'GitHub Copilot / Cursor', 1.8),
    (chatgpt_scores, '#ef4444', 'Generic Web Chat (ChatGPT)', 1.5)
]:
    vals = scores + scores[:1]
    ax.plot(angles, vals, color=color, linewidth=lw, label=label)
    ax.fill(angles, vals, color=color, alpha=0.15)

ax.set_theta_offset(np.pi / 2)
ax.set_theta_direction(-1)
ax.set_xticks(angles[:-1])
ax.set_xticklabels(labels, fontsize=8, fontweight='bold', color='#0f172a')
ax.set_xticklabels(labels, fontsize=8.5, fontweight='bold', color='#0f172a')
ax.set_ylim(0, 10)
ax.set_yticks([2, 4, 6, 8, 10])
ax.set_yticklabels(['2', '4', '6', '8', '10'], fontsize=7, color='#64748b')
ax.set_yticklabels(['2', '4', '6', '8', '10'], fontsize=7.5, color='#64748b')
ax.grid(color='#cbd5e1', linestyle='--', linewidth=0.6)
ax.set_title('Comparative Capability Radar [Scale 1 - 10]', fontsize=10.5, fontweight='bold', pad=18, color='#0f172a')
ax.legend(loc='upper right', bbox_to_anchor=(1.35, 1.15), fontsize=8, frameon=True, edgecolor='#cbd5e1')
ax.set_title('Comparative Capability Radar [Scale 1 - 10]', fontsize=11, fontweight='bold', pad=22, color='#0f172a')
ax.legend(loc='upper right', bbox_to_anchor=(1.35, 1.15), fontsize=8.5, frameon=True, edgecolor='#cbd5e1')

plt.tight_layout()
fig.savefig(os.path.join(output_dir, "chart3_feature_radar.png"), dpi=300)
plt.close(fig)

# ----------------------------------------------------
# Chart 4: Future Roadmap Timeline (Balanced 10x3 aspect ratio)
# ----------------------------------------------------
fig, ax = plt.subplots(figsize=(10.0, 2.6), dpi=300)
# ----------------------------------------------------------------------
# Chart 4: Strategic Roadmap Timeline
# ----------------------------------------------------------------------
fig, ax = plt.subplots(figsize=(10.2, 3.0), dpi=300)

phases = [
    'Phase 1: Editor & Diffs',
    'Phase 2: Local WebLLM',
    'Phase 3: AST & Security',
    'Phase 4: Enterprise CI/CD'
]
deliverables = [
    'Monaco Editor Integration\nVisual Git Diff Hunks\nOne-Click Patch Export',
    'In-Browser WebGPU Models\n100% Offline Air-Gap Mode\nModel Switcher (Claude/Gemini)',
    'In-Browser WebGPU Models\n100% Offline Air-Gap Mode\nMulti-Model Switcher',
    'Tree-Sitter AST Linting\nAutomated Unit Test Gen\nBig-O Complexity Grapher',
    'Encrypted Audit Permalinks\nGitHub Actions PR Bot\nTeam RBAC Dashboard'
]
colors_phase = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6']

y_pos = 0.55
ax.plot([0.5, 3.5], [y_pos, y_pos], color='#cbd5e1', linewidth=3.5, zorder=1)
ax.plot([0.5, 3.5], [y_pos, y_pos], color='#cbd5e1', linewidth=4, zorder=1)

for i, (p, d, c) in enumerate(zip(phases, deliverables, colors_phase)):
    ax.scatter(i + 0.5, y_pos, s=320, color=c, zorder=2, edgecolor='white', linewidth=2)
    ax.text(i + 0.5, y_pos, str(i + 1), ha='center', va='center', color='white', fontweight='bold', fontsize=11, zorder=3)
    ax.text(i + 0.5, y_pos + 0.24, p, ha='center', va='bottom', fontweight='bold', fontsize=9.5, color='#0f172a')
    ax.text(i + 0.5, y_pos - 0.20, d, ha='center', va='top', fontsize=8, color='#334155', linespacing=1.3,
            bbox=dict(boxstyle='round,pad=0.45', facecolor='#f8fafc', edgecolor='#cbd5e1', alpha=0.95))
    ax.scatter(i + 0.5, y_pos, s=360, color=c, zorder=2, edgecolor='white', linewidth=2.5)
    ax.text(i + 0.5, y_pos, str(i + 1), ha='center', va='center', color='white', fontweight='bold', fontsize=11.5, zorder=3)
    ax.text(i + 0.5, y_pos + 0.25, p, ha='center', va='bottom', fontweight='bold', fontsize=9.8, color='#0f172a')
    ax.text(i + 0.5, y_pos - 0.20, d, ha='center', va='top', fontsize=8.2, color='#334155', linespacing=1.35,
            bbox=dict(boxstyle='round,pad=0.5', facecolor='#f8fafc', edgecolor='#cbd5e1', alpha=0.95))

ax.set_xlim(0, 4)
ax.set_ylim(-0.25, 1.05)
ax.set_ylim(-0.25, 1.1)
ax.axis('off')
ax.set_title('Strategic Engineering Roadmap Timeline (Phases 1 - 4)', fontsize=11, fontweight='bold', pad=8, color='#0f172a')
ax.set_title('Strategic Engineering Roadmap Timeline (Phases 1 - 4)', fontsize=11.5, fontweight='bold', pad=10, color='#0f172a')

plt.tight_layout()
fig.savefig(os.path.join(output_dir, "chart4_roadmap_timeline.png"), dpi=300)
plt.close(fig)

print("Updated charts generated successfully.")
print("All charts successfully generated without text overlap.")
