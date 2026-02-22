#group of functions 
#to plot values / SR matrix / visited matrix / etc
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns

########################################################
# Plotting functions for values history: TD LEARNING BASE CLASS
########################################################
def plot_values_history(maze, r, values_history, log_every=50):
    n = 1 + len(values_history)
    fig, axes = plt.subplots(1, n, figsize=(4 * n, 4))
    if n == 1:
        axes = [axes]

    # First ax: maze with reward info (same as plot_maze_with_rewards)
    ax0 = axes[0]
    plot_r = np.where(maze == 1, r, np.nan)
    im0 = ax0.imshow(plot_r, cmap='RdYlGn', vmin=-1, vmax=1)
     #todo generalize to any maze shape/ currently works only for square 
    for i in range(maze.shape[0]): 
        for j in range(maze.shape[1]):
            if maze[i, j] == 1:
                ax0.text(j, i, f'{r[i,j]:.0f}', ha='center', va='center', color='black')
            else:
                ax0.text(j, i, 'X', ha='center', va='center', color='gray')
    ax0.set_title('Maze + rewards')
    ax0.set_xticks(range(maze.shape[1]))
    ax0.set_yticks(range(maze.shape[0]))

    # Rest: value heatmaps over training
    for k in range(len(values_history)):
        ax = axes[k + 1]
        # mask walls so only free cells show values
        v = np.where(maze == 1, values_history[k], np.nan)
        sns.heatmap(v, ax=ax, cmap='RdYlGn', annot=True, cbar_kws={'label': 'value'}, vmin=-1, vmax=1)
        ax.set_title(f'Values (step {(k+1)*log_every})')
        ax.set_xticks(range(maze.shape[1]))
        ax.set_yticks(range(maze.shape[0]))

    plt.tight_layout()
    plt.show()
    plt.savefig("values_history.png")

########################################################
# Plotting functions for SR learning base class
# - plot SR matrix history
# - plot SR rows on maze
# - plot SR columns at reward on maze
########################################################

def plot_maze_barrier_free_start(maze, r, s_0, ax=None, title='Maze: barrier=X, free=0, start=S'):
    """
    Visualize maze: barrier = black, free = white, reward cells = green/red filled boxes.
    maze: (H, W), 1=free, 0=barrier
    r: (H, W), reward per cell (0 = neutral)
    s_0: (2,) array [row, col] of start state
    """
    if ax is None:
        fig, ax = plt.subplots(1, 1, figsize=(6, 6))
    H, W = maze.shape
    # RGB image: barrier=black, free=white, reward+=green, reward-=red
    bg = np.ones((H, W, 3))
    for i in range(H):
        for j in range(W):
            if maze[i, j] == 0:
                bg[i, j] = (0, 0, 0)  # barrier: black
            elif r[i, j] > 0:
                bg[i, j] = (0.4, 0.85, 0.4)  # reward +1: green
            elif r[i, j] < 0:
                bg[i, j] = (0.95, 0.35, 0.35)  # reward -1: red
            else:
                bg[i, j] = (1, 1, 1)  # free: white
    ax.imshow(bg)
    ax.set_xticks(range(W))    
    ax.set_yticks(range(H))
    ax.set_title(title)
    plt.savefig("maze_barrier_free_start.png")
    return ax

def plot_sr_matrix_history(maze, sr_matrix_history, name, log_every=50, mask_zero=True):
    n = len(sr_matrix_history)
    fig, axes = plt.subplots(1, n, figsize=(4 * n, 4))
    if n == 1:
        axes = [axes]
    cmap = plt.cm.RdYlGn.copy()
    if mask_zero:
        cmap.set_bad(color='white')
    for k in range(len(sr_matrix_history)):
        ax = axes[k]
        M = sr_matrix_history[k].astype(float)
        if mask_zero:
            M = np.where(M == 0, np.nan, M)
        sns.heatmap(M, ax=ax, cmap=cmap, annot=True, cbar_kws={'label': 'transition probability'}, vmin=0, vmax=1)
        ax.set_title(f'SR matrix (step {(k+1)*log_every})')
        ax.set_xticks(range(maze.shape[1]))
        ax.set_yticks(range(maze.shape[0]))

    plt.tight_layout()
    plt.show()
    plt.savefig(f"{name}_sr_matrix_history.png")

def plot_sr_row_on_maze(maze, sr_matrix, row_idx, ax=None, mask_zero=True):
    """
    Plot one row of the SR matrix (successor representation from state row_idx)
    projected onto the 2D maze. Optionally mask cells where SR value is below min_value.

    - maze: (H, W), 1=free, 0=wall
    - sr_matrix: (n_states, n_states), row-major flat state index
    - row_idx: flat index of the source state (row of sr_matrix)
    - mask_zero: if True, cells with SR=0 are not colored (shown as white)
    """
    n_rows, n_cols = maze.shape
    row_1d = sr_matrix[row_idx, :].reshape(n_rows, n_cols)
    # mask walls
    projected = np.where(maze == 1, row_1d, np.nan)
    if mask_zero:
        projected = np.where(projected == 0, np.nan, projected)
    if ax is None:
        fig, ax = plt.subplots(1, 1, figsize=(5, 5))
    cmap = plt.cm.viridis.copy()
    cmap.set_bad(color='white')
    sns.heatmap(projected, ax=ax, cmap=cmap, annot=True, cbar_kws={'label': 'M(row_idx, ·)'},
                xticklabels=range(n_cols), yticklabels=range(n_rows))
    ax.set_title(f'SR row {row_idx} on maze (source state)')
    return ax

def plot_sr_rows_on_maze(maze, sr_matrix, name, row_indices=None, n_cols=4):
    """
    Plot multiple SR rows projected onto the maze in a grid.
    row_indices: list of flat state indices to plot; if None, plot all (can be many).
    min_value: mask cells with SR value below this so only "big enough" values show.
    """
    n_states = maze.shape[0] * maze.shape[1]
    if row_indices is None:
        row_indices = list(range(n_states))
    n_plots = len(row_indices)
    n_rows = (n_plots + n_cols - 1) // n_cols
    fig, axes = plt.subplots(n_rows, n_cols, figsize=(4 * n_cols, 4 * n_rows))
    axes = np.atleast_2d(axes)
    for idx, row_idx in enumerate(row_indices):
        ax = axes.flat[idx]
        plot_sr_row_on_maze(maze, sr_matrix, row_idx, ax=ax)
    for idx in range(n_plots, axes.size):
        axes.flat[idx].set_visible(False)
    plt.tight_layout()
    plt.savefig(f"{name}_sr_rows_on_maze.png")
    return fig

def plot_sr_col_on_maze(maze, sr_matrix, col_idx, ax=None, title=None, mask_zero=True):
    """
    Plot one column of the SR matrix (successor representation *to* state col_idx)
    projected onto the 2D maze. M(:, s') = "from each state, expected discounted visits to s'".

    - maze: (H, W), 1=free, 0=wall
    - sr_matrix: (n_states, n_states), row-major flat state index
    - col_idx: flat index of the *target* state s' (column of sr_matrix)
    - mask_zero: if True, cells with SR=0 are not colored (shown as white)
    """
    n_rows, n_cols = maze.shape
    if not isinstance(col_idx, list):      
        col_1d = sr_matrix[:, col_idx].reshape(n_rows, n_cols)
    else:
        col_1d = np.zeros((n_rows, n_cols))
        for i in range(len(col_idx)):
            col_1d += sr_matrix[:, col_idx[i]].reshape(n_rows, n_cols)
    projected = np.where(maze == 1, col_1d, np.nan) #project the col on the maze
    if mask_zero:
        projected = np.where(projected == 0, np.nan, projected)
    if ax is None:
        fig, ax = plt.subplots(1, 1, figsize=(5, 5))
    cmap = plt.cm.viridis.copy()
    cmap.set_bad(color='white')
    sns.heatmap(projected, ax=ax, cmap=cmap, annot=True, cbar_kws={'label': "M(·, s')"},
                xticklabels=range(n_cols), yticklabels=range(n_rows))
    if title is None:
        title = f"SR column s'={col_idx} on maze (target state)"
    ax.set_title(title)
    return ax

def plot_sr_col_at_reward_on_maze(maze, r, sr_matrix, name):
    """
    Plot M(:, s') on the maze when s' is each reward state.
    One subplot per reward state; saved as {name}_sr_col_at_reward.png.
    """
    n_rows, n_cols = maze.shape
    reward_flat = r.flatten()
    reward_indices = [i for i in range(len(reward_flat)) if reward_flat[i] != 0]
    if not reward_indices:
        return None
    n_plots = len(reward_indices)
    n_cols_sub = min(n_plots, 4)
    n_rows_sub = (n_plots + n_cols_sub - 1) // n_cols_sub
    fig, axes = plt.subplots(n_rows_sub, n_cols_sub, figsize=(4 * n_cols_sub, 4 * n_rows_sub))
    axes = np.atleast_2d(axes)
    for idx, s_prime in enumerate(reward_indices):
        ax = axes.flat[idx]
        r_val = reward_flat[s_prime]
        plot_sr_col_on_maze(maze, sr_matrix, s_prime, ax=ax,
                            title=f"M(·, s') s'=reward (r={r_val:.0f})")
    for idx in range(n_plots, axes.size):
        axes.flat[idx].set_visible(False)
    plt.tight_layout()
    plt.savefig(f"{name}_sr_col_at_reward.png")
    return fig

def plot_field_on_maze(maze, field_2d, ax=None, title=None, cbar_label="value", mask_walls=True):
    """Plot a (H, W) field on the maze; walls are masked as nan."""
    H, W = maze.shape
    assert field_2d.shape == (H, W)
    if ax is None:
        fig, ax = plt.subplots(1, 1, figsize=(5, 5))
    cmap = plt.cm.viridis.copy()
    cmap.set_bad(color='white')
    sns.heatmap(field_2d, ax=ax, cmap=cmap, annot=True, cbar_kws={'label': cbar_label},
                xticklabels=range(W), yticklabels=range(H))
    if title is not None:
        ax.set_title(title)
    return ax

def plot_sr_open_field_fig2c(maze, sr_matrix, col_indices=None, name='open_field',
                             share_caxis=True, annot=False, n_cols=3, figsize_per=3, mask_zero=True):
    """
    Plot SR columns as 2D open-field place fields (Figure 2c style from Stachenfeld et al. 2017).
    Each subplot is M(·, s') for one state s', reshaped to the 2D maze layout.

    - maze: (H, W), 1=free, 0=wall (use all 1s for open field)
    - sr_matrix: (n_states, n_states)
    - col_indices: flat indices of states s' to plot; if None, plot a grid of states (e.g. 9)
    - share_caxis: use same vmin/vmax for all panels
    - annot: if True, show values in cells (no for paper-style)
    - mask_zero: if True, cells with SR=0 are not colored (shown as white)
    """
    n_rows, n_cols_maze = maze.shape
    n_states = maze.shape[0] * maze.shape[1]
    if col_indices is None:
        # Default: 9 panels in a 3x3 grid, spread over the field (e.g. corners + center + mid-edges)
        n_plots = 9
        row_vals = [0, n_rows // 2, n_rows - 1]
        col_vals = [0, n_cols_maze // 2, n_cols_maze - 1]
        col_indices = []
        for ri in row_vals:
            for ci in col_vals:
                col_indices.append(ri * n_cols_maze + ci)
    else:
        n_plots = len(col_indices)

    n_plot_rows = (n_plots + n_cols - 1) // n_cols
    fig, axes = plt.subplots(n_plot_rows, n_cols, figsize=(figsize_per * n_cols, figsize_per * n_plot_rows),
                             squeeze=False)
    vmin, vmax = None, None
    if share_caxis:
        all_vals = []
        for idx in col_indices:
            col_1d = sr_matrix[:, idx].reshape(n_rows, n_cols_maze)
            projected = np.where(maze == 1, col_1d, np.nan)
            if mask_zero:
                projected = np.where(projected == 0, np.nan, projected)
            all_vals.append(projected[~np.isnan(projected)])
        if all_vals:
            concat = np.concatenate(all_vals)
            if len(concat) > 0:
                vmin, vmax = np.nanmin(concat), np.nanmax(concat)

    cmap = plt.cm.viridis.copy()
    if mask_zero:
        cmap.set_bad(color='white')
    for i, s_prime in enumerate(col_indices):
        ax = axes.flat[i]
        col_1d = sr_matrix[:, s_prime].reshape(n_rows, n_cols_maze)
        projected = np.where(maze == 1, col_1d, np.nan)
        if mask_zero:
            projected = np.where(projected == 0, np.nan, projected)
        im = ax.imshow(projected, cmap=cmap, vmin=vmin, vmax=vmax, aspect='equal')
        if annot:
            for ri in range(n_rows):
                for ci in range(n_cols_maze):
                    if maze[ri, ci] == 1:
                        ax.text(ci, ri, f'{projected[ri, ci]:.2f}', ha='center', va='center', fontsize=6)
        ax.set_xticks(range(n_cols_maze))
        ax.set_yticks(range(n_rows))
        ax.set_title(f"s' = {s_prime}", fontsize=10)
    for j in range(n_plots, axes.size):
        axes.flat[j].set_visible(False)
    plt.colorbar(im, ax=axes.ravel().tolist(), label="M(·, s')", shrink=0.6)
    plt.suptitle("SR place fields (open field)", y=1.02)
    plt.tight_layout()
    plt.savefig(f"{name}_sr_open_field_fig2c.png", bbox_inches='tight')
    return fig