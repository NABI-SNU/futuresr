#group of functions 
#to plot values / SR matrix / visited matrix / etc
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns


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

def plot_sr_matrix_history(maze, sr_matrix_history, log_every=50):
    n = len(sr_matrix_history)
    fig, axes = plt.subplots(1, n, figsize=(4 * n, 4))
    if n == 1:
        axes = [axes]

    for k in range(len(sr_matrix_history)):
        ax = axes[k]
        sns.heatmap(sr_matrix_history[k], ax=ax, cmap='RdYlGn', annot=True, cbar_kws={'label': 'transition probability'}, vmin=0, vmax=1)
        ax.set_title(f'SR matrix (step {(k+1)*log_every})')
        ax.set_xticks(range(maze.shape[1]))
        ax.set_yticks(range(maze.shape[0]))ls
        
    plt.tight_layout()
    plt.show()
    plt.savefig("sr_matrix_history.png")