import numpy as np
from .TD_learning import TD_learning_base
import itertools as it


class SR_learning_base(TD_learning_base):
    def __init__(self, maze, r, values):
        super().__init__(maze, r, values)
        """
        initialize TD learning base class with additional attributes for SR learning
        - all_states: list of all states in the maze (each state encoded as 2d coords)
        - n_states: number of states in the maze
        - sr_matrix: transition probability matrix, initialized to identity
        
        - for successor representation, we do not need to store reward (r)
        --> however, we still compute V using sr_matrix @ reward_vec
        """
        self.values = values.astype(np.float32)
        self.all_states = [
            np.array(s) for s in it.product(range(maze.shape[0]), range(maze.shape[1]))
        ]
        self.n_states = maze.shape[0] * maze.shape[1]
        self.sr_matrix = np.eye(self.n_states, dtype=np.float32)
        # precomputed index lookup: O(1) instead of O(n) linear scan
        self._state_idx = {
            (int(s[0]), int(s[1])): i for i, s in enumerate(self.all_states)
        }

    def state2idx(self, state):
        return self._state_idx[(int(state[0]), int(state[1]))]

    def M(self, s, s_new):
        idx_s = self.state2idx(s)
        idx_s_new = self.state2idx(s_new)
        return self.sr_matrix[idx_s, idx_s_new]

    def set_M(self, s, s_new, value, sr_matrix):
        idx_s = self.state2idx(s)
        idx_s_new = self.state2idx(s_new)
        sr_matrix[idx_s, idx_s_new] = value

    def random_policy(self, s, beta=5):
        possible_next_states = [
            s + d for d in np.array([[1, 0], [-1, 0], [0, 1], [0, -1]])
        ]
        filtered = list(filter(self.valid_state, possible_next_states))
        vs = np.array(
            [1 for s in filtered]
        )  # random walk (differs from TD learning base)
        p = self.softmax(vs, beta)
        return filtered[np.random.choice(range(len(filtered)), 1, p=p)[0]]

    def same_state(self, s1, s2):
        return np.all(s1 == s2)

    def SR_learning(self, s_0, max_iter=500, alpha=0.1, gamma=0.9, log_every=50):
        s_new = s_0
        assert self.valid_state(s_0), "start state is not valid, please check the maze"
        s = None
        sr_matrix_history = []

        for i in range(max_iter):
            s = s_new
            s_new = self.random_policy(s)

            self.inc_visited(s_new)

            # vectorized SR update: replaces O(n) inner loop with matrix ops
            idx_s = self.state2idx(s)
            idx_s_new = self.state2idx(s_new)

            # one-hot indicator for current state
            I_vec = np.zeros(self.n_states, dtype=np.float32)
            I_vec[idx_s] = 1.0

            # delta = I(s, :) + gamma * M(s_new, :) - M(s, :)
            # M(s, :) += alpha * delta
            delta = (
                I_vec + gamma * self.sr_matrix[idx_s_new, :] - self.sr_matrix[idx_s, :]
            )
            self.sr_matrix[idx_s, :] += alpha * delta

            if self.R(s_new) != 0:  # if reached goal, set s_new to start state
                s_new = s_0

            if i % log_every == 0:
                sr_matrix_history.append(self.sr_matrix.copy())
        return sr_matrix_history

    def get_V(self, reward_vec=None):
        """Compute value function V(s) = M @ r.
        If reward_vec is provided, use it instead of self.r (reward decoupling).
        """
        if reward_vec is None:
            reward_vec = self.r.flatten()
        else:
            reward_vec = np.asarray(reward_vec).flatten()
        v_sr = (self.sr_matrix @ reward_vec).reshape(self.maze.shape)
        return v_sr


class L2_dist_learning:
    """
    default using maze derived already
    """

    def __init__(self, maze):
        H, W = maze.shape
        self.rr, self.cc = np.meshgrid(np.arange(H), np.arange(W), indexing="ij")

    def dist_matrix(self, row, col):
        # does not take account of the wall
        d = np.sqrt((self.rr - row) ** 2 + (self.cc - col) ** 2).astype(float)
        return d
