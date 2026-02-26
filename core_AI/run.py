import numpy as np
import itertools as it
import matplotlib.pyplot as plt
import seaborn as sns
import argparse
import time

try:  # Import: core_AI 폴더에서 실행할 때는 from core_AI import ... / run.py에서 실행할 때는 from ... import ...
    from core_AI.TD_learning import TD_learning_base
    from core_AI.maze import MazeGenerator
    from core_AI.SR_learning import SR_learning_base
    from core_AI.visualize import (
        plot_maze_barrier_free_start,
        plot_sr_matrix_history,
        plot_sr_rows_on_maze,
        plot_sr_col_at_reward_on_maze,
        plot_sr_open_field_fig2c,
    )
except ImportError:
    from TD_learning import TD_learning_base
    from maze import MazeGenerator
    from SR_learning import SR_learning_base
    from visualize import (
        plot_maze_barrier_free_start,
        plot_sr_matrix_history,
        plot_sr_rows_on_maze,
        plot_sr_col_at_reward_on_maze,
        plot_sr_open_field_fig2c,
    )


def str2bool(v):
    if isinstance(v, bool):
        return v
    if v.lower() in ("yes", "true", "t", "y", "1"):
        return True
    elif v.lower() in ("no", "false", "f", "n", "0"):
        return False
    else:
        raise argparse.ArgumentTypeError("Boolean value expected.")


def get_parser():
    parser = argparse.ArgumentParser()

    # maze generation params
    parser.add_argument("--seed", type=int, default=42, help="Seed for reproducibility")
    parser.add_argument(
        "--barrier_type",
        type=str,
        default="horizontal",
        help="Barrier type: horizontal, diagonal, random, or none (open field for Fig 2c)",
    )
    parser.add_argument("--maze_size", type=int, default=10, help="Maze size")
    parser.add_argument("--reward_num", type=int, default=1, help="Number of rewards")

    # mode for training
    parser.add_argument(
        "--sr_learning",
        type=str2bool,
        default="True",
        help="SR_learning option: True or False",
    )
    parser.add_argument(
        "--td_learning", type=str2bool, default="False", help="TD option: True or False"
    )

    # visualize option
    parser.add_argument(
        "--visualize",
        type=str2bool,
        default="True",
        help="Visualize option: True or False",
    )
    return parser


def set_maze_cfg(args):
    maze_size = args.maze_size
    barrier_type = args.barrier_type
    reward_num = args.reward_num
    name = f"maze_{maze_size}_bar_{barrier_type}_re_{reward_num}"
    return name


def learn(args):
    """
    MazeGenerator: generates maze, reward, start state (valid based on the maze / reward)
    SR_learning_base: implements SR learning algorithm
    returns maze, reward, start state, SR learning base object, SR matrix history, value function V(s)
    """
    #! uses MazeGenerator class to generate maze, reward, start state
    maze, r, s_0 = MazeGenerator(size=args.maze_size).generate_maze(
        barrier_type=args.barrier_type, reward_num=args.reward_num
    )
    sr = SR_learning_base(maze, r, values=np.zeros(maze.shape))
    sr_matrix_history = sr.SR_learning(s_0)
    v_sr = sr.get_V()
    print(v_sr)
    return maze, r, s_0, sr, sr_matrix_history, v_sr


def main():
    args = get_parser().parse_args()
    np.random.seed(args.seed)
    if args.sr_learning:
        maze, r, s_0, sr, sr_matrix_history, v_sr = learn(
            args
        )  # maze_size, barrier_type, reward_num is set through args
        # visualizing
        if args.visualize:
            plot_maze_barrier_free_start(
                maze, r, s_0
            )  # plot: maze with barrier and free start #todo 얘는 지금 plot이 더러워서 안 쓰시는 게 나을 겁니다!

            name = set_maze_cfg(args)  # name for saving figures
            plot_sr_matrix_history(
                maze, sr_matrix_history, name
            )  # 2-a plot: SR matrix history #todo 얘는 괜찮습니다!

            plot_sr_col_at_reward_on_maze(
                maze, r, sr.sr_matrix, name
            )  # 2-b plot: SR column at reward #todo 얘는 괜찮습니다!

            # 2D open-field SR place fields (when no barriers)
            if (maze == 0).sum() == 0:
                plot_sr_open_field_fig2c(
                    maze, sr.sr_matrix, name=name, share_caxis=True, annot=False
                )  # 2-c plot: SR open field #todo 얘는 괜찮습니다!

    elif args.td_learning:
        pass  # todo implement comparison of TD learning // SR learning
    """
    with different reward distributions
    - TD learning: goes through learning process for each reward distribution
    - SR learning: learns SR once regardless of all reward distributions
    """


if __name__ == "__main__":
    main()

# def example_maze():
#     #todo use this with TD to show mechanism diffs - maybe connect with Maze Generator?
#     s_0 = np.array([2,0])

#     maze = np.array([
#         [1,1,1,1],
#         [1,0,1,1],
#         [1,0,1,1],
#         [1,1,1,1]
#     ])
#     r = np.array([
#         [0,0,0,0],
#         [0,0,0,1],
#         [0,0,0,-1],
#         [0,0,0,0]
#     ])

#     values = np.zeros(maze.shape) #, dtype=float()) #todo for now assume zero as init
#     sr = SR_learning_base(maze, r, values)
#     sr_matrix_history = sr.SR_learning(s_0)
#     v_sr = sr.get_V()
#     print(v_sr)
#     from visualize import plot_sr_matrix_history
#     plot_sr_matrix_history(maze, sr_matrix_history)

# n_states = maze.shape[0] * maze.shape[1]
# s0_flat = int(s_0[0] * maze.shape[1] + s_0[1])
# row_indices = [0, s0_flat, n_states // 4, n_states // 2]
# plot_sr_rows_on_maze(maze, sr.sr_matrix, name, row_indices=row_indices)
