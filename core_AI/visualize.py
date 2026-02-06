#group of functions 
#to plot values / SR matrix / visited matrix / etc
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns


def plot_maze_barrier_free_start(maze, r, s_0, ax=None, title='Maze: barrier=X, free=0, start=S'):
    """
    Visualize maze with: barrier as X, free as 0, start state as S, reward cells as +1/-1.
    maze: (H, W), 1=free, 0=barrier
    r: (H, W), reward per cell (0 = neutral)
    s_0: (2,) array [row, col] of start state
    """
    if ax is None:
        fig, ax = plt.subplots(1, 1, figsize=(6, 6))
    H, W = maze.shape
    # background: free=0 (light), barrier=1 (dark) for contrast
    bg = np.where(maze == 1, 0.0, 1.0)  # free 0, barrier 1
    ax.imshow(bg, cmap='gray', vmin=0, vmax=1)
    for i in range(H):
        for j in range(W):
            if maze[i, j] == 0:
                ax.text(j, i, 'X', ha='center', va='center', color='white', fontsize=12)
            else:
                is_start = (s_0[0] == i and s_0[1] == j)
                val = r[i, j]
                if is_start:
                    label = 'S'
                    color = 'blue'
                elif val != 0:
                    label = f'{int(val):+d}'
                    color = 'green' if val > 0 else 'red'
                else:
                    label = '0'
                    color = 'black'
                ax.text(j, i, label, ha='center', va='center', color=color, fontsize=10)
    ax.set_xticks(range(W))
    ax.set_yticks(range(H))
    ax.set_title(title)
    plt.savefig("maze_barrier_free_start.png")
    return ax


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

def plot_sr_matrix_history(maze, sr_matrix_history, name, log_every=50):
    n = len(sr_matrix_history)
    fig, axes = plt.subplots(1, n, figsize=(4 * n, 4))
    if n == 1:
        axes = [axes]

    for k in range(len(sr_matrix_history)):
        ax = axes[k]
        sns.heatmap(sr_matrix_history[k], ax=ax, cmap='RdYlGn', annot=True, cbar_kws={'label': 'transition probability'}, vmin=0, vmax=1)
        ax.set_title(f'SR matrix (step {(k+1)*log_every})')
        ax.set_xticks(range(maze.shape[1]))
        ax.set_yticks(range(maze.shape[0]))

    plt.tight_layout()
    plt.show()
    plt.savefig(f"{name}_sr_matrix_history.png")

def plot_sr_row_on_maze(maze, sr_matrix, row_idx, ax=None):
    """
    Plot one row of the SR matrix (successor representation from state row_idx)
    projected onto the 2D maze. Optionally mask cells where SR value is below min_value.

    - maze: (H, W), 1=free, 0=wall
    - sr_matrix: (n_states, n_states), row-major flat state index
    - row_idx: flat index of the source state (row of sr_matrix)
    - min_value: if set, cells with SR value < min_value are masked (nan) so only "big enough" values show
    """
    n_rows, n_cols = maze.shape
    row_1d = sr_matrix[row_idx, :].reshape(n_rows, n_cols)
    # mask walls
    projected = np.where(maze == 1, row_1d, np.nan)
    if ax is None:
        fig, ax = plt.subplots(1, 1, figsize=(5, 5))
    sns.heatmap(projected, ax=ax, cmap='viridis', annot=True, cbar_kws={'label': 'M(row_idx, ·)'},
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