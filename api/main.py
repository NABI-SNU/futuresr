from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import ORJSONResponse

from api.routers.eigen import eigen_router
from api.routers.learning import learning_router
from api.routers.maze import maze_router

app = FastAPI(
    title="Future-SR API",
    description="Interactive SR/TD Learning Maze Visualization",
    default_response_class=ORJSONResponse,
)

app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(maze_router, prefix="/api/maze", tags=["maze"])
app.include_router(learning_router, prefix="/api/learn", tags=["learning"])
app.include_router(eigen_router, prefix="/api/eigen", tags=["eigen"])
