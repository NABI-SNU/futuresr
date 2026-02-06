import numpy as np
from matplotlib import pyplot as plt

class TD_learning_base():
    def __init__(self, maze, r, values):
        self.maze = maze #possible path encoded as 1 
        self.r = r #reward values in the path 
        self.values = values #assumed to be initialized to 0 for all states
        # self.values = np.zeros(maze.shape) #initialize values to 0 for all states
        self.visited = np.zeros(maze.shape) #assume all states are not visited initially
        
    def V(self, s):
        return self.values[s[0],s[1]]

    def R(self, s):
        return self.r[s[0],s[1]]

    def get_visited(self, s):
        return self.visited[s[0],s[1]]

    def inc_visited(self, s):
        self.visited[s[0],s[1]] += 1.0
        
    def set_V(self, s, value):
        self.values[s[0],s[1]] = value
        
    def in_maze(self, s): #in the range of the maze
        return s[0] >= 0 and s[0] < self.maze.shape[0] and s[1] >= 0 and s[1] < self.maze.shape[1]

    def is_free(self, s): #not blocked by walls 
        return self.maze[s[0],s[1]] == 1
        
    def valid_state(self, s): 
        '''
        valid state: s in the range of the maze, not blocked by walls
        '''
        return self.in_maze(s) and self.is_free(s)

    def sigmoid(self, x):
        return 1 / (1 + np.exp(-x))

    def softmax(self, values, beta=10):
        values = np.exp(values) * beta
        return values / np.sum(values)
        
    def policy(self, s):
        '''
        input: current state s
        output: the next state s_new

        output is driven from possible four directions from the current state s
        with highest possible probability using V(s)
        '''
        possible_next_states = [s + d for d in np.array([[1,0],[-1,0],[0,1],[0,-1]])]
        filtered = list(filter(self.valid_state, possible_next_states))
        vs = np.array([self.V(s) for s in filtered])
        p = self.softmax(vs)
        return filtered[np.random.choice(range(len(filtered)), 1, p=p)[0]]

    def alpha(self, s):
        return 1 / (self.get_visited(s) + 1)

    def TD_learning(self, s_0, max_iter=500, alpha=0.1, gamma=0.9): #! should i make it a one run / or multiple for visualization / training 
        '''
        TD learning algorithm to update the value function V(s)
        input: maze, reward, value function V(s)
        output: updated value function V(s)

        the algorithm is as follows:
        1. choose a random start state s_0
        2. choose a next state s_new according to the policy
        3. if the next state has not been visited, set the value to the reward

        additional: plot the values history every 50 iterations
        '''
        s_new = s_0
        assert self.valid_state(s_0), "start state is not valid, please check the maze"
        s = None
        values_history = []
        for i in range(max_iter):
            s = s_new
            s_new = self.policy(s)
            if self.get_visited(s_new) == 0:
                #if the next state has not been visited, set the value to the reward
                self.set_V(s_new, self.R(s_new))
            self.inc_visited(s_new)

            #update the value of s using the bellman equation
            #nudge V(s) towards the reward and the value of the next state by lr (alpha)
            new_V = self.V(s) + alpha * (self.R(s_new) + gamma * self.V(s_new) - self.V(s))
            self.set_V(s, new_V)

            #if the next state is the goal, reset to the start
            if self.R(s_new) != 0:
                s_new = s_0

            if i % 50 == 0:
                values_history.append(self.values.copy())
        return values_history
    

if __name__ == "__main__":
    import seaborn as sns
    s_0 = np.array([2,0])
    #here we can call maze from maze 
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
    values = np.zeros(maze.shape)
    td = TD_learning_base(maze, r, values)
    val_history = td.TD_learning(s_0) #start from s_0 
    from visualize import plot_values_history
    plot_values_history(maze, r, val_history)
    # print(np.round(val_history[-1], 3))
    # sns.heatmap(val_history[-1], annot=True)
    # plt.savefig("values_history.png")