# eigendecomposition to visualize grid cells
import numpy as np
import matplotlib.pyplot as plt
import itertools as it
from .maze import *


########################################################
# making transition matrix from maze
########################################################
def transition_matrix(maze):
    m = make_matrix_from(maze)
    return m / m.sum(axis=1)


def make_matrix_from(maze):

    def in_maze(s):
        return s[0] >= 0 and s[0] < maze.shape[0] and s[1] >= 0 and s[1] < maze.shape[1]

    def is_free(s):
        return maze[s[0], s[1]] == 1

    def valid_state(s):
        return in_maze(s) and is_free(s)

    states = [
        np.array(s)
        for s in it.product(range(maze.shape[0]), range(maze.shape[1]))
        if maze[s[0], s[1]] == 1
    ]
    adja = np.eye(len(states))
    idx = np.zeros(maze.shape, dtype=np.int32)
    c = 0
    for i in range(maze.shape[0]):
        for j in range(maze.shape[1]):
            if maze[i, j] == 0:
                continue
            idx[i, j] = c
            c += 1

    for i, state in enumerate(states):
        possible_next_states = [
            state + d for d in np.array([[1, 0], [-1, 0], [0, 1], [0, -1]])
        ]
        filtered = list(filter(valid_state, possible_next_states))
        for f in filtered:
            adja[i, idx[f[0], f[1]]] = 1
            adja[idx[f[0], f[1]], i] = 1
    return adja


def sr_matrix_from(maze, gamma):
    T = transition_matrix(maze)
    n = T.shape[0]
    return np.linalg.inv(np.eye(n) - gamma * T)


########################################################
# Eigendecomposition and plotting eigvec to the maze
########################################################
def eigdecomp(M):
    """
    input: matrix M
    output: eigenvectors sorted by eigenvalues in descending order

    considering that M is transition matrix (row stochastic)
    biggest eigval = 1 (steady state)

    - 재밌는 부분: when there are multiple eigvals = 1, the eigenvectors are not unique -> multiple solutions
    """
    E, V = np.linalg.eig(M)
    idx = np.argsort(E)[::-1]
    return V[:, idx[:]].astype(float), E


def vec2maze(vec, maze):
    """
    plotting eigen vector to the shape of the maze
    """
    vec_iter = iter(vec)
    res = []
    walls = []
    for i in range(maze.shape[0]):
        for j in range(maze.shape[1]):
            if maze[i, j] == 1:
                res.append(next(vec_iter))
            else:
                res.append(0)
    return np.array(res).reshape(maze.shape)


def plot_eigvecs(eig_vecs, maze, grid_size=10, filename=None, figsize=(15, 15)):
    plt.figure(figsize=figsize)
    for i in range(eig_vecs.shape[0] - 1):
        if i >= grid_size**2:
            break
        ax = plt.subplot(grid_size, grid_size, i + 1)
        ax.matshow(vec2maze(eig_vecs[:, i + 1], maze), cmap="RdBu_r")
        ax.axes.get_xaxis().set_ticks([])
        ax.axes.get_yaxis().set_ticks([])
        plt.grid(False)
    plt.tight_layout()
    if filename is not None:
        plt.savefig(filename, bbox_inches="tight")
    plt.show()


########################################################
# Plotting from maze
########################################################
def plot_from_maze(maze, filename=None, figsize=(15, 15), grid_size=5, gamma=0.9):
    """
    plotting the eigenvectors of the SR matrix
    input: maze, filename, figsize, grid_size, gamma
    output: None
    """
    M = sr_matrix_from(maze, gamma)
    V, E = eigdecomp(M)
    V[V < 0] = 0
    plot_eigvecs(V, maze, grid_size=grid_size, filename=filename, figsize=figsize)


def plot_maze(maze, filename=None, figsize=(15, 15)):
    """
    plotting the maze
    input: maze, filename, figsize
    output: None
    """
    plt.figure(figsize=figsize)
    plt.imshow(maze, cmap="gray", vmin=0, vmax=1)  # 0=black (wall), 1=white (free)
    plt.xticks(range(maze.shape[1]))
    plt.yticks(range(maze.shape[0]))
    plt.title("Maze")
    plt.savefig(filename)
    plt.show()


if __name__ == "__main__":

    #! Case of using MazeGenerator class: open field
    maze, R, S_0 = MazeGenerator(size=10).generate_maze(
        barrier_type="horizontal", reward_num=1
    )
    plot_from_maze(maze, filename="eigvec_maze_horizontal.png")
    plot_maze(maze, filename="maze_horizontal.png")
    maze2, R, S_0 = MazeGenerator(size=10).generate_maze(
        barrier_type="diagonal", reward_num=1
    )
    plot_from_maze(maze2, filename="gen_maze_diagonal.png")
    plot_maze(maze2, filename="maze_diagonal.png")

    #! Case of using default maze: ex) hairpinmaze
    maze3 = hairpin_maze()
    plot_from_maze(maze3, filename="eigvec_maze_hairpin.png")
    plt.matshow(maze3, cmap="gray", vmin=0, vmax=1)  # 0=black (wall), 1=white (free)
    plt.savefig("maze_hairpin.png", bbox_inches="tight")

    maze4, start, end = hairpin_maze_general(9)
    plot_from_maze(maze4, filename="eigvec_maze_hairpin_general.png")
    plot_maze(maze4, filename="maze_hairpin_general.png")
