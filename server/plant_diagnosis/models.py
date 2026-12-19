"""
PyTorch model architecture definitions for Uzhavu Plant Disease Diagnosis.

Ported directly from the Tomato Leaf Disease Classification project (`models.py`)
to preserve identical architecture layers and state_dict compatibility across all
4 trained checkpoints:
- MobileNetV3-Large
- EfficientNet-B0
- ResNet18
- DenseNet121
"""

from typing import Tuple
import torch.nn as nn
import torchvision.models as models
from torchvision.models import (
    DenseNet121_Weights,
    EfficientNet_B0_Weights,
    MobileNet_V3_Large_Weights,
    ResNet18_Weights,
)

SUPPORTED_MODELS = [
    "mobilenet_v3_large",
    "efficientnet_b0",
    "resnet18",
    "densenet121",
]


def count_parameters(model: nn.Module) -> Tuple[int, int]:
    """Calculates trainable and total parameters of a PyTorch module."""
    total_params = sum(p.numel() for p in model.parameters())
    trainable_params = sum(p.numel() for p in model.parameters() if p.requires_grad)
    return trainable_params, total_params


def estimate_model_size_mb(model: nn.Module) -> float:
    """Estimates the memory size of the model parameters in megabytes (MB)."""
    total_params = sum(p.numel() for p in model.parameters())
    return (total_params * 4.0) / (1024.0 * 1024.0)


def freeze_backbone(model: nn.Module, model_name: str) -> None:
    """Freezes all feature extractor parameters, keeping only the classifier head trainable."""
    for param in model.parameters():
        param.requires_grad = False

    model_name = model_name.lower()
    if model_name in ("mobilenet_v3_large", "efficientnet_b0", "densenet121"):
        for param in model.classifier.parameters():
            param.requires_grad = True
    elif model_name == "resnet18":
        for param in model.fc.parameters():
            param.requires_grad = True
    else:
        raise ValueError(f"Unsupported model_name '{model_name}' for backbone freezing.")


def unfreeze_backbone(model: nn.Module) -> None:
    """Unfreezes all parameters across the entire model for fine-tuning."""
    for param in model.parameters():
        param.requires_grad = True


def get_model(
    model_name: str,
    num_classes: int = 8,
    pretrained: bool = True,
    freeze_backbone_flag: bool = True,
) -> Tuple[nn.Module, str]:
    """
    Constructs one of the 4 comparative CNN architectures with the exact
    Dropout(0.3) + Linear head matching the saved checkpoints.
    """
    name_clean = model_name.lower().strip()

    if name_clean == "mobilenet_v3_large":
        weights = MobileNet_V3_Large_Weights.DEFAULT if pretrained else None
        model = models.mobilenet_v3_large(weights=weights)
        in_features = model.classifier[3].in_features
        model.classifier[3] = nn.Sequential(
            nn.Dropout(p=0.3),
            nn.Linear(in_features, num_classes),
        )
        display_name = "MobileNetV3-Large"

    elif name_clean == "efficientnet_b0":
        weights = EfficientNet_B0_Weights.DEFAULT if pretrained else None
        model = models.efficientnet_b0(weights=weights)
        in_features = model.classifier[1].in_features
        model.classifier = nn.Sequential(
            nn.Dropout(p=0.3),
            nn.Linear(in_features, num_classes),
        )
        display_name = "EfficientNet-B0"

    elif name_clean == "resnet18":
        weights = ResNet18_Weights.DEFAULT if pretrained else None
        model = models.resnet18(weights=weights)
        in_features = model.fc.in_features
        model.fc = nn.Sequential(
            nn.Dropout(p=0.3),
            nn.Linear(in_features, num_classes),
        )
        display_name = "ResNet18"

    elif name_clean == "densenet121":
        weights = DenseNet121_Weights.DEFAULT if pretrained else None
        model = models.densenet121(weights=weights)
        in_features = model.classifier.in_features
        model.classifier = nn.Sequential(
            nn.Dropout(p=0.3),
            nn.Linear(in_features, num_classes),
        )
        display_name = "DenseNet121"

    else:
        raise ValueError(
            f"Model '{model_name}' not supported. Choose from: {SUPPORTED_MODELS}"
        )

    if freeze_backbone_flag:
        freeze_backbone(model, name_clean)

    return model, display_name
