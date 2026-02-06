import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
import itertools as it
%matplotlib inline

#this file contains the functions to generate the mazes in fig 6-8 in the paper

def square_maze(size):
    return np.ones((size, size))

def circular_maze(size):
    r = size // 2 - 1
    a, b = r, r

    y,x = np.ogrid[-a:size-a, -b:size-b]
    mask = x*x + y*y <= r*r

    maze = np.zeros((size, size))
    maze[mask] = 1
    return maze

def trapezoidal_maze(size, repeats=5):
    tri_idx = np.triu_indices(size)
    base_maze = np.ones((size, size))
    base_maze[tri_idx] = 0
    maze_upper = np.repeat(base_maze, repeats, axis=1)
    maze_lower = np.flip(maze_upper, axis=0)
    maze_mid = np.ones((size, size*repeats))
    maze = np.vstack([maze_upper, maze_mid, maze_lower])
    return maze

def hexagonal_maze(size):
    tri_idx = np.triu_indices(size)
    tri_maze = np.ones((size, size))
    tri_maze[tri_idx] = 0
    
    upper = np.hstack([np.flip(tri_maze, axis=1), np.ones((size, int(size*1.7))), tri_maze])
    upper = np.repeat(upper, 2, axis=0)
    lower = np.flip(upper, axis=0)
    mid = np.ones((size, 3*size))
    return np.vstack([upper, lower])
    
def hairpin_maze():
    return np.array([
        [1,1,1,1,1],
        [1,0,1,0,1],
        [1,0,1,0,1],
        [1,0,1,0,1],
        [1,1,1,1,1]
    ])


def multicomp_maze():
    maze = np.ones((20, 20))
    maze[:, 10] = 0
    maze[13, range(10)] = 0
    maze[7, range(10, 20)] = 0
    maze[10,10] = 1
    maze[13,5] = 1
    maze[7,15] = 1
    return maze


def multicomp_maze_circ():
    maze = np.ones((20, 20))
    maze[:, 10] = 0
    maze[13, range(10)] = 0
    maze[7, range(10, 20)] = 0
    maze[3,10] = 1
    maze[16,10] = 1
    maze[13,5] = 1
    maze[7,15] = 1
    return maze
