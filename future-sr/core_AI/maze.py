import numpy as np

# this file contains the functions to generate the mazes in fig 6-8 in the paper


def square_maze(size):
    return np.ones((size, size))


def circular_maze(size):
    r = size // 2 - 1
    a, b = r + 1, r + 1

    y, x = np.ogrid[-a : size - a, -b : size - b]
    mask = x * x + y * y <= r * r

    maze = np.zeros((size, size))
    maze[mask] = 1
    maze[0, :] = 0
    maze[-1, :] = 0
    maze[:, 0] = 0
    maze[:, -1] = 0
    return maze


def trapezoidal_maze(size, repeats=5):
    tri_idx = np.triu_indices(size)
    base_maze = np.ones((size, size))
    base_maze[tri_idx] = 0
    maze_upper = np.repeat(base_maze, repeats, axis=1)
    maze_lower = np.flip(maze_upper, axis=0)
    maze_mid = np.ones((size, size * repeats))
    maze = np.vstack([maze_upper, maze_mid, maze_lower])
    return maze


def hexagonal_maze(size):
    tri_idx = np.triu_indices(size)
    tri_maze = np.ones((size, size))
    tri_maze[tri_idx] = 0

    upper = np.hstack(
        [np.flip(tri_maze, axis=1), np.ones((size, int(size * 1.7))), tri_maze]
    )
    upper = np.repeat(upper, 2, axis=0)
    lower = np.flip(upper, axis=0)
    mid = np.ones((size, 3 * size))
    return np.vstack([upper, lower])


# Border
def hairpin_maze():
    return np.array(
        [
            [0, 0, 0, 0, 0, 0, 0],
            [0, 1, 0, 1, 1, 1, 0],
            [0, 1, 0, 1, 0, 1, 0],
            [0, 1, 0, 1, 0, 1, 0],
            [0, 1, 0, 1, 0, 1, 0],
            [0, 1, 1, 1, 0, 1, 0],
            [0, 0, 0, 0, 0, 0, 0],
        ]
    )


def hairpin_maze_general(size):
    """
    Generate a hairpin maze where `size` means the number of horizontal arms.
    The maze starts in the horizontal direction from (1, 1).
    """
    if size < 2:
        raise ValueError("size (number of arms) must be >= 2")

    # rows: border + (arm, wall, arm, wall, ... , arm) + border
    n_rows = 2 * size + 1
    n_cols = max(2 * size + 1, 7)
    g = np.ones((n_rows, n_cols), dtype=np.int8)

    # Outer border walls
    g[0, :] = 0
    g[-1, :] = 0
    g[:, 0] = 0
    g[:, -1] = 0

    # Separation walls between horizontal arms with alternating side openings
    # to create the hairpin U-turn path.
    for wall_row in range(2, n_rows - 1, 2):
        g[wall_row, 1 : n_cols - 1] = 0
        if ((wall_row // 2) - 1) % 2 == 0:
            g[wall_row, n_cols - 2] = 1  # opening at right side
        else:
            g[wall_row, 1] = 1  # opening at left side

    start = (1, 1)
    free_cells = np.argwhere(
        (g == 1)
        & ~((np.indices(g.shape)[0] == start[0]) & (np.indices(g.shape)[1] == start[1]))
    )
    if len(free_cells) == 0:
        raise ValueError("No free cells available for end state selection")

    end_idx = np.random.choice(len(free_cells), size=3, replace=len(free_cells) < 3)
    return g, start, [tuple(free_cells[i]) for i in end_idx]


def multicomp_maze():  # todo expand to generalized sizes
    maze = np.ones((20, 20))
    maze[:, 10] = 0
    maze[13, range(10)] = 0
    maze[7, range(10, 20)] = 0
    maze[10, 10] = 1
    maze[13, 5] = 1
    maze[7, 15] = 1
    return maze


def multicomp_maze_circ():  # todo expand to generalized sizes
    maze = np.ones((20, 20))
    maze[:, 10] = 0
    maze[13, range(10)] = 0
    maze[7, range(10, 20)] = 0
    maze[3, 10] = 1
    maze[16, 10] = 1
    maze[13, 5] = 1
    maze[7, 15] = 1
    return maze


class MazeGenerator:
    """
    class to construct a 2d open field maze, initiated with no barriers / rewards
    - generate_maze func: adds barriers / rewards / punishments
    """

    def __init__(self, size):
        # seed for reproducibility
        self.size = size
        self.maze = np.ones((size, size))
        self.r = np.zeros((size, size))

    def add_horizontal_barrier(self, length=None):  # adhoc for now just horizontal
        if length is None:
            barrier_length = self.size // 3
        else:
            barrier_length = length
        mid = self.size // 2
        x = np.random.choice(range(self.size - barrier_length), replace=False)
        self.maze[mid, x : x + barrier_length] = 0
        self.r[mid, x : x + barrier_length] = 0

    def add_diagonal_barrier(self):
        barrier_length = self.size // 3
        x = np.random.choice(range(self.size - barrier_length), replace=False)
        for i in range(barrier_length):
            for j in range(barrier_length):
                self.maze[x + i, x + j] = 0
                self.r[x + i, x + j] = 0

    def add_reward(self, num=1):  # may be reward / punishment
        free_flat = np.where(self.maze.flatten() == 1)[0]  # indices where maze == 1
        n_free = len(free_flat)
        if num > 0 and num <= n_free:
            idx = np.random.choice(free_flat, size=num, replace=False)
            rewards = np.random.choice([1, -1], num)
            for idx_i, reward in zip(idx, rewards):
                self.r.flat[idx_i] = reward
        elif num == 0:
            pass
        else:
            raise ValueError(
                f"Number of rewards must be between 0 and the number of free cells (maze==1), got num={num}, n_free={n_free}"
            )

    def generate_maze(self, barrier_type="horizontal", reward_num=1, length=None):
        """
        barrier added first, then rewards... (for now)
        barrier_type: 'horizontal', 'diagonal', 'random', or 'none' (open field)
        """
        if barrier_type is None or barrier_type == "none":
            pass
        elif barrier_type == "horizontal":
            self.add_horizontal_barrier(length=length)
        elif barrier_type == "random":
            self.add_random_barrier()  # todo implement
        elif barrier_type == "diagonal":
            self.add_diagonal_barrier()
        else:
            raise NotImplementedError("Barrier type not implemented")
        self.add_reward(reward_num)

        free_state_idx = np.where(self.maze.flatten() == 1)[0]  # no barrier
        neutral_state_idx = np.where(self.r.flatten() == 0)[0]  # no reward / punishment
        possible_states = set(free_state_idx) & set(
            neutral_state_idx
        )  # free and neutral
        flat_idx = np.random.choice(list(possible_states))
        s_0 = np.array(np.unravel_index(flat_idx, self.maze.shape))  # (row, col)
        return self.maze, self.r, s_0


if __name__ == "__main__":
    maze, start, end = hairpin_maze_general(9)
    print(maze)
    print("start:", start, "end:", end)
    import matplotlib.pyplot as plt

    plt.imshow(maze, interpolation="nearest")
    plt.xticks(range(9))
    plt.yticks(range(9))
    plt.scatter([start[1], end[1]], [start[0], end[0]], marker="o")
    # plt.savefig("hairpin_maze_big.png")
