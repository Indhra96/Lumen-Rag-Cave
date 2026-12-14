# Fetch the model once

The repository bundles the quantized Xenova `all-MiniLM-L6-v2` ONNX model and
its tokenizer in `public/models/Xenova/all-MiniLM-L6-v2/`. If recreating the
assets, download `config.json`, `tokenizer.json`, `tokenizer_config.json`,
`special_tokens_map.json`, and `onnx/model_quantized.onnx` from
<https://huggingface.co/Xenova/all-MiniLM-L6-v2/tree/main> into those same
paths. Model license: Apache-2.0; see the model card for provenance.

Run `npm ci` and then `npm run precompute` to regenerate the demo vectors.
The application disables remote model access; these downloads are a build-time
maintenance step, never a runtime request.
