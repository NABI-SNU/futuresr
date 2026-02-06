import numpy as np
from TD_learning import TD_learning_base
import itertools as it

class SR_learning_base(TD_learning_base):
    def __init__(self, maze, r, values):
        super().__init__(maze, r, values)
        '''
        initialize TD learning base class with additional attributes for SR learning
        - all_states: list of all states in the maze (each state encoded as 2d coords)
        - n_states: number of states in the maze
        - sr_matrix: transition probability matrix, initialized to identity
        
        - for successor representation, we do not need to store reward (r)
        --> however, we still compute V using sr_matrix @ reward_vec
        '''
        self.values = values.astype(np.float32)
        self.all_states = [np.array(s) for s in it.product(range(maze.shape[0]), range(maze.shape[1]))]
        self.n_states = maze.shape[0] * maze.shape[1]
        self.sr_matrix = np.eye(self.n_states, dtype=np.float32)

    def state2idx(self, state):
        for i in range(len(self.all_states)):
            if np.all(self.all_states[i] == state):
                return i
            
    def M(self, s, s_new):
        idx_s = self.state2idx(s)
        idx_s_new = self.state2idx(s_new)
        return self.sr_matrix[idx_s, idx_s_new]

    def set_M(self, s, s_new, value, sr_matrix):
        idx_s = self.state2idx(s)
        idx_s_new = self.state2idx(s_new)
        sr_matrix[idx_s, idx_s_new] = value
        
    def random_policy(self, s, beta=5):
        possible_next_states = [s + d for d in np.array([[1,0],[-1,0],[0,1],[0,-1]])]
        filtered = list(filter(self.valid_state, possible_next_states))
        vs = np.array([1 for s in filtered]) #random walk (differs from TD learning base)
        p = self.softmax(vs, beta)
        return filtered[np.random.choice(range(len(filtered)), 1, p=p)[0]]

    def same_state(self, s1, s2):
        return np.all(s1 == s2)

    def SR_learning(self, s_0, max_iter=500, alpha=0.1, gamma=0.9):
        s_new = s_0
        assert self.valid_state(s_0), "start state is not valid, please check the maze"
        s = None
        sr_matrix_history = []

        for i in range(max_iter):
            s = s_new
            s_new = self.random_policy(s)
            
            self.inc_visited(s_new)
            next_sr_matrix = self.sr_matrix.copy()
            #update the SR matrix, for each column (s_prime) in current state s
            for s_prime in self.all_states:
                I = 1 if self.same_state(s, s_prime) else 0
                new_M = self.M(s, s_prime) + alpha * (I + gamma * self.M(s_new, s_prime) - self.M(s, s_prime))
                self.set_M(s, s_prime, new_M, next_sr_matrix)
            self.sr_matrix = next_sr_matrix
            
            if self.R(s_new) != 0: #if reached goal, set s_new to start state
                s_new = s_0

            if i % 50 == 0:
                sr_matrix_history.append(self.sr_matrix.copy())
        return sr_matrix_history

    def get_V(self):
        reward_vec = np.array(self.r.flatten())
        v_sr = (self.sr_matrix @ reward_vec).reshape(self.maze.shape)
        return v_sr


if __name__ == "__main__":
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

    values = np.zeros(maze.shape) #, dtype=float())
    sr = SR_learning_base(maze, r, values)
    sr_matrix_history = sr.SR_learning(s_0)
    v_sr = sr.get_V()
    print(v_sr)
    from visualize import plot_sr_matrix_history
    plot_sr_matrix_history(maze, sr_matrix_history)
