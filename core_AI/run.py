import numpy as np
from TD_learning import TD_learning_base
import itertools as it
import matplotlib.pyplot as plt
import seaborn as sns
import argparse
import time
from maze import MazeGenerator
from SR_learning import SR_learning_base
from visualize import plot_maze_barrier_free_start, plot_sr_matrix_history, plot_sr_rows_on_maze


def get_parser():
    parser = argparse.ArgumentParser()
    #maze generation params 
    parser.add_argument('--seed', type=int, default=42, help='Seed for reproducibility')
    parser.add_argument('--barrier_type', type=str, default='horizontal', help='Barrier type: horizontal or diagonal or randome')
    parser.add_argument('--maze_size', type=int, default=10, help='Maze size')
    parser.add_argument('--reward_num', type=int, default=1, help='Number of rewards')
    
    #mode for training
    parser.add_argument('--sr_learning', type=str, default='True', help='SR_learning option: True or False')
    parser.add_argument('--td_learning', type=str, default='False', help='TD option: True or False')

    #visualize option 
    parser.add_argument('--visualize', type=str, default='True', help='Visualize option: True or False')
    return parser

def set_maze_cfg(args):
    maze_size = args.maze_size
    barrier_type = args.barrier_type
    reward_num = args.reward_num
    name = f'maze_{maze_size}_bar_{barrier_type}_re_{reward_num}'
    return name

def learn(args):
    maze, r, s_0 = MazeGenerator(size=args.maze_size).generate_maze(barrier_type=args.barrier_type, reward_num=args.reward_num)
    sr = SR_learning_base(maze, r, values=np.zeros(maze.shape))
    sr_matrix_history = sr.SR_learning(s_0)
    v_sr = sr.get_V()
    print(v_sr)
    return maze, r, s_0, sr, sr_matrix_history, v_sr


def example_maze():
    #todo use this with TD to show mechanism diffs - maybe connect with Maze Generator? 
    s_0 = np.array([2,0])

    maze = np.array([
        [1,1,1,1],
        [1,0,1,1],
        [1,0,1,1],
        [1,1,1,1]
    ])
    r = np.array([
        [0,0,0,0],
        [0,0,0,1],
        [0,0,0,-1],
        [0,0,0,0]    
    ])

    values = np.zeros(maze.shape) #, dtype=float()) #todo for now assume zero as init 
    sr = SR_learning_base(maze, r, values)
    sr_matrix_history = sr.SR_learning(s_0)
    v_sr = sr.get_V()
    print(v_sr)
    from visualize import plot_sr_matrix_history
    plot_sr_matrix_history(maze, sr_matrix_history)

def main():
    args = get_parser().parse_args()
    np.random.seed(args.seed)

    if args.sr_learning and args.td_learning:
        #todo implement comparison of two algorithms 
        pass 
    elif args.sr_learning: #SR_learning only 
        maze, r, s_0, sr, sr_matrix_history, v_sr = learn(args)
        
        #visualizing
        if args.visualize:
            plot_maze_barrier_free_start(maze, r, s_0)
            name = set_maze_cfg(args) 
            plot_sr_matrix_history(maze, sr_matrix_history, name)
            #todo make plot 3d heatmpa!!! well 2d works but 
            n_states = maze.shape[0] * maze.shape[1]
            s0_flat = int(s_0[0] * maze.shape[1] + s_0[1])
            row_indices = [0, s0_flat, n_states // 4, n_states // 2]
            plot_sr_rows_on_maze(maze, sr.sr_matrix, name, row_indices=row_indices)

if __name__ == "__main__":
    main()