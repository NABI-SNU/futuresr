"""numpy와 Python 리스트 간 변환 유틸리티"""
import numpy as np
from typing import List, Any


def numpy_to_list(arr: np.ndarray) -> List:
    """numpy 배열을 Python 리스트로 변환"""
    if arr is None:
        return None
    return arr.tolist()


def list_to_numpy(lst: List) -> np.ndarray:
    """Python 리스트를 numpy 배열로 변환"""
    if lst is None:
        return None
    return np.array(lst)


def serialize_numpy(obj: Any) -> Any:
    """numpy 객체를 JSON 직렬화 가능한 형태로 변환"""
    if isinstance(obj, np.ndarray):
        return obj.tolist()
    elif isinstance(obj, np.integer):
        return int(obj)
    elif isinstance(obj, np.floating):
        return float(obj)
    elif isinstance(obj, dict):
        return {k: serialize_numpy(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [serialize_numpy(item) for item in obj]
    else:
        return obj
