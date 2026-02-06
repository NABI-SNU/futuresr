import numpy as np

# class TD_learning: #! todo make it a class 
class TD_learning_base():
    def __init__(self, s_0, maze, r, values, visited, alpha=0.1, gamma=0.9):
        self.s_0 = s_0
        self.maze = maze
        self.r = r
        self.values = values
        self.visited = visited
        self.alpha = alpha
        self.gamma = gamma
        
        
    def V(self, s):
        return self.values[s[0],s[1]]

    def R(self, s):
        return r[s[0],s[1]]

    def get_visited(s):
        return visited[s[0],s[1]]

    def inc_visited(s):
        visited[s[0],s[1]] += 1.0
        
    def set_V(s, value):
        values[s[0],s[1]] = value
        
    def in_maze(s): #in the range of the maze
        return s[0] >= 0 and s[0] < maze.shape[0] and s[1] >= 0 and s[1] < maze.shape[1]

    def is_free(s): #not blocked by walls 
        return maze[s[0],s[1]] == 1
        
    def valid_state(s): 
        '''
        a valid state is when s is in the range of the maze
        and not blocked by walls
        '''
        return in_maze(s) and is_free(s)

    def sigmoid(x):
        return 1 / (1 + np.exp(-x))

    def softmax(values, beta=10):
        values = np.exp(values) * beta
        return values / np.sum(values)
        
    def policy(s):
        '''
        input: current state s
        output: the next state s_new

        output is driven from possible four directions from the current state s
        with highest possible probability using V(s)
        '''
        possible_next_states = [s + d for d in np.array([[1,0],[-1,0],[0,1],[0,-1]])]
        filtered = list(filter(valid_state, possible_next_states))
        vs = np.array([V(s) for s in filtered])
        p = softmax(vs)
        return filtered[np.random.choice(range(len(filtered)), 1, p=p)[0]]

    def alpha(s):
        return 1 / (get_visited(s) + 1)



def TD_learning(s_0, maze, r, values, visited, alpha=0.1, gamma=0.9):
    '''
    TD learning algorithm to update the value function V(s)
    input: maze, reward, value function V(s)
    output: updated value function V(s)

    the algorithm is as follows:
    1. choose a random start state s_0
    2. choose a next state s_new according to the policy
    3. if the next state has not been visited, set the value to the reward
    4. update the value of s using the bellman equation
    5. if the next state is the goal, reset to the start
    6. repeat for 500 iterations
    '''
    s_new = s_0
    s = None
    for i in range(500):
        s = s_new
        s_new = policy(s)
        if get_visited(s_new) == 0:
            #if the next state has not been visited, set the value to the reward
            set_V(s_new, R(s_new))
        inc_visited(s_new)

        #update the value of s using the bellman equation
        #nudge V(s) towards the reward and the value of the next state by lr (alpha)
        new_V = V(s) + alpha * (R(s_new) + gamma * V(s_new) - V(s))
        set_V(s, new_V)

        #if the next state is the goal, reset to the start
        if R(s_new) != 0:
            s_new = s_0
    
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
    values = np.zeros(maze.shape)
    visited = np.zeros(maze.shape)
    TD_learning(s_0, maze, r, values, visited)
    print(np.round(values, 3))
    sns.heatmap(values, annot=True)