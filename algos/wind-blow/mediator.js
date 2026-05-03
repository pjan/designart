class Mediator {
    constructor() {
    }

    call(f, x, y, o, weight=1, rotateAmount = 0, size = 1) {
        let pGraphic = pg5;
        if (x < w1 || y < h1 || x > ww1 || y > hh1) {
            pGraphic = pg;
        } else if (x < w2 || y < h2 || x > ww2 || y > hh2) {
            pGraphic = pg2;
        } else if (x < w3 || y < h3 || x > ww3 || y > hh3) {
            pGraphic = pg3;
        } else if (x < w4 || y < h4 || x > ww4 || y > hh4) {
            pGraphic = pg4;
        }
        this.doWork(pGraphic, x, y, rotateAmount, size, f, o, weight);
    }

    doWork(pGraphic, x, y, rotateAmount, size, f, o, weight) {
        pGraphic.push();
        pGraphic.translate(x, y);
        this.applyRotation(radians(rotateAmount), pGraphic);
        f(o, pGraphic, weight);
        pGraphic.pop();
    }

    applyRotation(rotateAmount, pGraphic) {
        pGraphic.rotate(rotateAmount)
    }
}